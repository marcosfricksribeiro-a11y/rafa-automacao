import { NextResponse } from 'next/server';
import { isLoggedIn } from '@/lib/auth';
import { saveAccount } from '@/lib/repo/accounts';
import { apagarConexao, garantirSegredo, salvarChave } from '@/lib/repo/zernio-config';
import { listarAmarracoes } from '@/lib/repo/zernio-contas';
import { amarrarContasDaZernio } from '@/lib/zernio/amarrar';
import { credencialDaConexao } from '@/lib/zernio/conexao';
import { credencialDaZernio } from '@/lib/zernio/credencial';
import { ErroZernio } from '@/lib/zernio/cliente';
import { cadastrarEntrada } from '@/lib/zernio/webhook';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Guarda e apaga a chave da Zernio desta instalação.
 *
 * A chave entra por formulário e sai por redirecionamento: ela nunca viaja na
 * URL, nem na resposta, nem no registro. O que a tela recebe de volta é só o
 * nome do resultado.
 */
export async function POST(request: Request) {
  const destino = new URL('/configuracao', request.url);
  if (!(await isLoggedIn())) return NextResponse.redirect(new URL('/login', request.url), 303);

  let dados: FormData;
  try {
    dados = await request.formData();
  } catch {
    destino.searchParams.set('zernio', 'erro');
    return NextResponse.redirect(destino, 303);
  }

  const acao = String(dados.get('acao') ?? '');

  try {
    if (acao === 'apagar') {
      await apagarConexao();
      destino.searchParams.set('zernio', 'desconectado');
      return NextResponse.redirect(destino, 303);
    }

    if (acao === 'chave') {
      const chave = String(dados.get('chave') ?? '').trim();
      const espaco = String(dados.get('espaco') ?? '').trim();
      /*
       * Só o que distingue chave de engano: comprimento e ausência de espaço.
       * Não conferimos prefixo porque a Zernio emite mais de uma família de
       * chave, e uma regra de formato que eu não medi recusaria a chave certa
       * de alguém sem jeito de contornar pela tela.
       */
      if (chave.length < 20 || /\s/.test(chave)) {
        destino.searchParams.set('zernio', 'chave-estranha');
        return NextResponse.redirect(destino, 303);
      }
      await salvarChave(chave, espaco);
      destino.searchParams.set('zernio', 'chave-salva');
      return NextResponse.redirect(destino, 303);
    }

    if (acao === 'webhook') {
      const chave = await credencialDaConexao();
      if (!chave) {
        destino.searchParams.set('zernio', 'sem-chave');
        return NextResponse.redirect(destino, 303);
      }
      /*
       * O endereço é montado a partir do endereço desta requisição, e não de
       * uma variável de ambiente: quem instala não configura domínio nenhum, e
       * um endereço fixo apontaria toda instalação para o painel de outra
       * pessoa. A tela mostra qual endereço foi cadastrado, para que um
       * endereço errado seja visível em vez de silencioso.
       */
      const url = new URL('/api/webhooks/zernio', request.url).toString();
      const segredo = await garantirSegredo();
      const { criada } = await cadastrarEntrada(chave, url, segredo);
      destino.searchParams.set('zernio', criada ? 'webhook-ligado' : 'webhook-ja-estava');
      return NextResponse.redirect(destino, 303);
    }

    /*
     * Passar uma conta da porta da Meta para a Zernio, a pedido e uma por vez.
     *
     * Amarrar não faz isso de propósito, e continua não fazendo: trocar a
     * credencial de uma conta que está entregando por causa de um clique para
     * organizar nomes derrubaria uma instalação que funciona. O que faltava era
     * a saída para o caso oposto, que é o de uma compradora em 11/12/2026: a
     * porta da Meta nunca entregou nada para a conta dela, e não havia como
     * trocar pela tela.
     *
     * Três guardas:
     *
     * - **o id da conta no Instagram vem da nossa tabela**, nunca do
     *   formulário. Formulário forjado só pode nomear uma conta já amarrada
     *   neste painel; sem isso, um campo escolhido por outra pessoa apontaria
     *   uma conta qualquer para a Zernio.
     * - **só com a conexão de pé**, senão a conta sai da porta da Meta e não
     *   entra em nenhuma: nada sairia por lado nenhum.
     * - **nada de automático**: é um clique por conta, e a tela diz antes que o
     *   token da Meta guardado nela é substituído.
     */
    if (acao === 'trocar-porta') {
      const chave = await credencialDaConexao();
      if (!chave) {
        destino.searchParams.set('zernio', 'sem-chave');
        return NextResponse.redirect(destino, 303);
      }
      const pedida = String(dados.get('conta') ?? '').trim();
      const amarracao = (await listarAmarracoes()).find((a) => a.contaZernio === pedida);
      if (!amarracao) {
        destino.searchParams.set('zernio', 'porta-nao-trocada');
        return NextResponse.redirect(destino, 303);
      }
      // Sem data de validade: quem renova é a Zernio, e marca não vence.
      await saveAccount(
        amarracao.igUserId,
        amarracao.usuario,
        credencialDaZernio(pedida),
        null,
        'zernio',
      );
      destino.searchParams.set('zernio', 'porta-trocada');
      return NextResponse.redirect(destino, 303);
    }

    if (acao === 'amarrar') {
      const chave = await credencialDaConexao();
      if (!chave) {
        destino.searchParams.set('zernio', 'sem-chave');
        return NextResponse.redirect(destino, 303);
      }
      /*
       * Uma passada que lê as contas do espaço e grava o par com a conta do
       * Instagram. A tela diz três coisas diferentes de propósito: amarrou,
       * amarrou e sobrou alguma, ou não havia o que amarrar. "Pronto" num
       * espaço vazio faria a pessoa esperar por um aviso que nunca vem.
       */
      const { amarradas, semId, jaPelaMeta } = await amarrarContasDaZernio(chave);
      destino.searchParams.set(
        'zernio',
        semId.length > 0
          ? 'amarrado-sem-id'
          : // Conta que já fala com a Meta neste painel continua por lá, e a
            // tela diz isso: silêncio aqui pareceria que ela mudou de porta.
            jaPelaMeta.length > 0
            ? 'amarrado-ja-pela-meta'
            : amarradas > 0
              ? 'amarrado'
              : 'amarrado-nada',
      );
      return NextResponse.redirect(destino, 303);
    }

    destino.searchParams.set('zernio', 'erro');
    return NextResponse.redirect(destino, 303);
  } catch (erro) {
    /*
     * Só o nome do erro vai para o registro, nunca o erro inteiro.
     *
     * A chave é parâmetro da consulta que falhou, e driver de banco costuma
     * repetir os parâmetros na mensagem. Registrar o erro cru copiaria a chave
     * de quem instalou para o log da hospedagem, que é lido por mais gente e
     * guardado por mais tempo do que o banco dela.
     */
    console.error(
      'Não consegui salvar a conexão com a Zernio.',
      erro instanceof Error ? erro.name : 'erro desconhecido',
      // O status da recusa da Zernio é número, e é o diagnóstico que importa
      // aqui: 401 é chave errada, 403 é chave restrita sem o grupo de
      // recursos. O corpo da resposta deles não entra.
      erro instanceof ErroZernio ? `status ${erro.status}` : '',
    );
    destino.searchParams.set(
      'zernio',
      acao === 'webhook' ? 'webhook-erro' : acao === 'amarrar' ? 'amarrar-erro' : 'erro',
    );
    return NextResponse.redirect(destino, 303);
  }
}
