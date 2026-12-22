import { lerConexao } from '@/lib/repo/zernio-config';
import { listarAmarracoes } from '@/lib/repo/zernio-contas';

/**
 * A conexão pela Zernio, na tela de configuração.
 *
 * Mora num arquivo próprio porque a tela de configuração viaja nos quatro
 * produtos e isto, por enquanto, só existe na Plataforma. Quem não tem recebe
 * a versão vazia pela substituição de `gancho-da-zernio.tsx`, e a tela de lá
 * fica byte a byte igual à de cá.
 *
 * A chave nunca volta para a tela: o que aparece são os quatro últimos
 * caracteres, para a pessoa reconhecer qual chave está guardada sem precisar
 * confiar na memória.
 */

const CARD = 'rounded-lg border border-linha-forte p-4';

/** O que a tela diz depois de salvar. Nenhum deles repete a chave. */
const RECADOS: Record<string, string> = {
  'chave-salva': 'Pronto: a chave foi guardada.',
  'chave-estranha':
    'Erro: isso não parece uma chave. Ela não tem espaços e é bem mais longa do que isso.',
  desconectado: 'Pronto: a conexão foi apagada deste painel e nada mais sai por aqui.',
  erro: 'Erro: não consegui guardar. Tente de novo.',
  'webhook-ligado':
    'Pronto: a Zernio passou a avisar este painel de mensagem, comentário e conversa nova.',
  'webhook-ja-estava': 'Pronto: este painel já estava cadastrado lá. Nada mudou.',
  'sem-chave':
    'Erro: conecte primeiro. Sem conexão não dá para cadastrar nada na Zernio.',
  'webhook-erro':
    'Erro: a Zernio recusou o cadastro. Confira se a chave tem permissão de mensagens e comentários.',
  conectado:
    'Pronto: a conexão pela Zernio está de pé. Agora cadastre este painel lá e ' +
    'amarre as contas, nos botões abaixo.',
  'autorizacao-negada':
    'A autorização não foi concluída: a permissão foi recusada na tela da Zernio. ' +
    'Nada mudou neste painel.',
  'autorizacao-vencida':
    'Erro: a autorização não valia mais. Clique em Conectar pela Zernio de novo, ' +
    'que começa outra.',
  'autorizacao-estranha':
    'Erro: a volta da Zernio chegou sem os dados da autorização. Comece de novo ' +
    'pelo botão Conectar pela Zernio.',
  'autorizacao-erro': 'Erro: a Zernio recusou a autorização. Tente de novo pelo botão.',
  'conectar-erro':
    'Erro: não consegui falar com a Zernio para começar a conexão. Tente de novo ' +
    'em alguns minutos.',
  amarrado: 'Pronto: as contas foram amarradas. A lista abaixo mostra como ficou.',
  /*
   * A frase antiga dizia que a conta continuava numa "conexão que está
   * entregando". No painel de uma compradora, em 11/12/2026, isso era falso: a
   * conta estava presa na porta da Meta, que nunca tinha entregado um evento
   * para ela, e a frase fazia a conta parecer bem conectada enquanto nada
   * chegava. A tela diz o que ela sabe (a conta continua pela Meta) e aponta o
   * botão, em vez de afirmar o que não mediu.
   */
  'amarrado-ja-pela-meta':
    'Pronto: as contas foram amarradas. Alguma delas está conectada pela Meta neste ' +
    'painel e continua por lá: amarrar não troca a porta de ninguém. Se a porta da ' +
    'Meta não estiver entregando, use o botão na linha da conta, na lista abaixo.',
  'porta-trocada':
    'Pronto: a conta passou a falar pela Zernio. O que sai e o que chega nela vem ' +
    'pelo conector deles agora.',
  'porta-nao-trocada':
    'Erro: não achei essa conta amarrada neste painel. Clique em Amarrar as contas e ' +
    'tente de novo.',
  'amarrado-sem-id':
    'Pronto, mas alguma conta ficou de fora: a Zernio ainda não leu o perfil dela. ' +
    'Espere alguns minutos e clique de novo.',
  'amarrado-nada':
    'Nenhuma conta do Instagram conectada na Zernio ainda. Conecte a conta no painel ' +
    'da Zernio e clique de novo aqui.',
  'amarrar-erro':
    'Erro: não consegui ler as contas na Zernio. Confira se a chave continua valendo.',
};

export async function SecaoDaZernio({ resultado }: { resultado?: string }) {
  const [conexao, amarracoes] = await Promise.all([lerConexao(), listarAmarracoes()]);
  const recado = RECADOS[resultado ?? ''] ?? null;

  return (
    <section className={CARD}>
      <h2 className="mb-1 font-medium">Conexão pela Zernio</h2>
      <p className="mb-3 text-sm text-tinta-fraca">
        Caminho alternativo ao aplicativo próprio na Meta. Com a sua conta da
        Zernio conectada aqui, o painel passa a ler e responder pelo conector
        deles, e você não precisa criar aplicativo nem passar por análise. A
        conexão é sua: fica no seu banco e nunca aparece nesta tela de volta.
      </p>

      {recado && <p className="mb-3 rounded bg-papel p-2 text-sm">{recado}</p>}

      {conexao.comoConectou !== 'nenhuma' ? (
        <div className="text-sm">
          {conexao.comoConectou === 'chave' ? (
            <p>
              Chave guardada, terminada em{' '}
              <strong className="font-mono">{conexao.chaveFinal}</strong>
              {conexao.espaco && (
                <>
                  , no espaço <strong className="font-mono">{conexao.espaco}</strong>
                </>
              )}
              .
            </p>
          ) : (
            /*
             * Conectado pelo botão: não existe chave para mostrar, e dizer
             * "sem chave" aqui faria parecer que falta algo. O que se mostra é
             * a permissão que ela deu, que é o que explica um 403 depois.
             */
            <p>
              <strong>Conectado pelo botão</strong>
              {conexao.espaco && (
                <>
                  , no espaço <strong className="font-mono">{conexao.espaco}</strong>
                </>
              )}
              . A autorização é sua e você pode retirá-la no painel da Zernio
              quando quiser.
              {conexao.escopo && (
                <>
                  {' '}
                  Permissão autorizada:{' '}
                  <span className="font-mono text-xs">{conexao.escopo}</span>.
                </>
              )}
            </p>
          )}
          <p className="mt-3 text-tinta-fraca">
            Com a conexão de pé, o painel já lê o que a Zernio devolve. Para
            ela também avisar na hora, cadastre este painel lá: é o botão
            abaixo, e ele pode ser clicado quantas vezes você quiser. Clicar de
            novo não cria cópia, e é o que arruma a situação em que as entregas
            começam a aparecer como recusadas.
          </p>
          <p className="mt-3 text-tinta-fraca">
            E amarre as contas: a Zernio avisa usando o nome que ela dá à conta,
            e o painel trabalha pelo número da conta no Instagram. Amarrar é
            dizer que os dois são a mesma conta. Sem isso o aviso chega e nada
            acontece. Clique de novo sempre que conectar uma conta nova lá.
          </p>

          {amarracoes.length > 0 && (
            <ul className="mt-3 space-y-1">
              {amarracoes.map((a) => (
                <li key={a.contaZernio} className="rounded bg-papel p-2 text-sm">
                  <strong>@{a.usuario || a.contaZernio}</strong> na Zernio é a conta{' '}
                  <span className="font-mono text-xs">{a.igUserId}</span> aqui.
                  {/*
                    A porta de cada conta, por linha, e o botão só onde ele tem
                    o que fazer.

                    Amarrar não troca a porta de ninguém, e isso continua
                    certo: instalação que funciona não muda de porta por um
                    clique para organizar nomes. Mas a conta cuja porta da Meta
                    nunca entregou ficava presa sem jeito de sair pela tela, e
                    era o caso de uma compradora em 11/12/2026. O preço da
                    troca está escrito antes do botão, porque o token da Meta
                    guardado na conta é substituído.
                  */}
                  {a.porta === 'meta' && (
                    <>
                      <p className="mt-2 text-tinta-fraca">
                        Hoje ela fala pela Meta neste painel. Se a porta da Meta
                        não estiver entregando, passe a conta para a Zernio: o
                        token da Meta guardado nela é substituído, e para voltar
                        você cola o token outra vez em Conta, no alto desta
                        página, no botão Conectar / reconectar conta.
                      </p>
                      <form method="post" action="/api/painel/zernio" className="mt-2">
                        <input type="hidden" name="acao" value="trocar-porta" />
                        <input type="hidden" name="conta" value={a.contaZernio} />
                        <button
                          type="submit"
                          className="rounded border border-linha-forte px-3 py-2 text-sm"
                        >
                          Passar esta conta para a Zernio
                        </button>
                      </form>
                    </>
                  )}
                  {a.porta === 'zernio' && (
                    <p className="mt-2 text-tinta-fraca">
                      Ela fala pela Zernio neste painel.
                    </p>
                  )}
                  {a.porta === 'fora-do-painel' && (
                    <p className="mt-2 text-tinta-fraca">
                      Esta conta ainda não existe neste painel. Clique em Amarrar
                      as contas, que é o botão que a cria.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <form method="post" action="/api/painel/zernio">
              <input type="hidden" name="acao" value="webhook" />
              <button
                type="submit"
                className="rounded border border-linha-forte px-3 py-2 text-sm"
              >
                Cadastrar este painel na Zernio
              </button>
            </form>
            <form method="post" action="/api/painel/zernio">
              <input type="hidden" name="acao" value="amarrar" />
              <button
                type="submit"
                className="rounded border border-linha-forte px-3 py-2 text-sm"
              >
                Amarrar as contas
              </button>
            </form>
            <form method="post" action="/api/painel/zernio">
              <input type="hidden" name="acao" value="apagar" />
              <button
                type="submit"
                className="rounded border border-linha-forte px-3 py-2 text-sm"
              >
                Desconectar
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/*
            O botão primeiro, e por um motivo prático: pelo botão ela entra na
            Zernio, escolhe o espaço e aprova, sem procurar chave em tela
            nenhuma. A chave colada continua existindo abaixo para quem já tem
            uma, ou prefere assim.
          */}
          <div>
            <a
              href="/api/painel/zernio/conectar"
              className="inline-block rounded border border-linha-forte px-3 py-2 text-sm font-medium"
            >
              Conectar pela Zernio
            </a>
            <p className="mt-2 text-sm text-tinta-fraca">
              Abre a tela da Zernio. Você entra na sua conta, escolhe o espaço
              de trabalho e aprova o acesso. A autorização é sua e você pode
              retirá-la lá quando quiser.
            </p>
          </div>

          <form method="post" action="/api/painel/zernio" className="flex flex-col gap-3">
            <input type="hidden" name="acao" value="chave" />
            <p className="text-sm text-tinta-fraca">Ou, se você já tem a chave do seu espaço:</p>
            <label className="block text-sm text-tinta-fraca">
              Chave da Zernio
              <input
                type="password"
                name="chave"
                autoComplete="off"
                placeholder="cole aqui a chave do seu espaço"
                className="mt-1 block w-full rounded border border-linha-forte p-2 font-mono text-xs"
              />
            </label>
            <label className="block text-sm text-tinta-fraca">
              Espaço de trabalho (opcional)
              <input
                type="text"
                name="espaco"
                autoComplete="off"
                className="mt-1 block w-full rounded border border-linha-forte p-2 font-mono text-xs"
              />
            </label>
            <button
              type="submit"
              className="self-start rounded border border-linha-forte px-3 py-2 text-sm"
            >
              Guardar a chave
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
