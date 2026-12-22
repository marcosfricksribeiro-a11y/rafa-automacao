import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

/**
 * Passar uma conta da porta da Meta para a Zernio, a pedido, por conta.
 *
 * **Por que existe.** Amarrar as contas não troca a porta de ninguém, e isso
 * está certo como padrão: trocar a credencial da Meta por causa de um clique
 * para organizar nomes derrubaria uma instalação que funciona. Só que a tela
 * dizia que a conta continuava numa "conexão que está entregando" — e no painel
 * da compradora Adriana, em 11/12/2026, essa frase era falsa: a conta
 * `dri_conde_` estava presa na porta da Meta, que nunca entregou um evento de
 * verdade para ela. Sem jeito de trocar pela tela, a saída seria escrever no
 * banco dela a mão.
 *
 * Então a troca passa a existir, com três guardas:
 *
 * - **por conta, e só a pedido**: o botão aparece na linha da conta que está
 *   pela Meta, e em nenhuma outra;
 * - **só conta já amarrada neste painel**: o id vem da nossa própria tabela, e
 *   não do formulário, senão um formulário forjado apontaria a conta para
 *   outro lugar;
 * - **só com a conexão de pé**: trocar sem conexão deixaria a conta sem porta
 *   nenhuma, e aí nada sai por lado nenhum.
 *
 * E a tela deixa de afirmar o que não mediu: ela diz que a conta continua pela
 * Meta, não que a Meta está entregando.
 */

const m = vi.hoisted(() => ({
  logado: true,
  chave: 'chave-do-espaco-dela' as string | null,
  amarracoes: [] as {
    contaZernio: string;
    igUserId: string;
    usuario: string | null;
    plataforma: string;
    amarradoEm: Date;
    porta: 'zernio' | 'meta' | 'fora-do-painel';
  }[],
  salvas: [] as unknown[][],
}));

vi.mock('@/lib/auth', () => ({
  isLoggedIn: async () => m.logado,
  requirePanelSession: async () => {},
}));
vi.mock('@/lib/repo/zernio-config', () => ({
  lerConexao: async () => ({
    temChave: true,
    chaveFinal: 'dela',
    espaco: 'espaco-1',
    atualizadoEm: null,
    comoConectou: 'chave' as const,
    escopo: '',
  }),
  salvarChave: async () => {},
  apagarConexao: async () => {},
  garantirSegredo: async () => 'segredo',
}));
vi.mock('@/lib/repo/zernio-contas', () => ({
  listarAmarracoes: async () => m.amarracoes,
}));
vi.mock('@/lib/zernio/conexao', () => ({ credencialDaConexao: async () => m.chave }));
vi.mock('@/lib/zernio/amarrar', () => ({ amarrarContasDaZernio: vi.fn() }));
vi.mock('@/lib/zernio/webhook', () => ({ cadastrarEntrada: vi.fn() }));
vi.mock('@/lib/repo/accounts', () => ({
  saveAccount: vi.fn(async (...argumentos: unknown[]) => {
    m.salvas.push(argumentos);
    return { id: 1 };
  }),
}));

import { SecaoDaZernio } from '@/app/(painel)/configuracao/zernio';
import { POST } from '@/app/api/painel/zernio/route';

const PELA_META = {
  contaZernio: 'acc_zern_dri',
  igUserId: '17841400271562799',
  usuario: 'dri_conde_',
  plataforma: 'instagram',
  amarradoEm: new Date('2026-12-10T12:00:00Z'),
  porta: 'meta' as const,
};

const tela = async (resultado?: string) =>
  renderToStaticMarkup(await SecaoDaZernio({ resultado }));

const pedido = (campos: Record<string, string>) => {
  const dados = new FormData();
  for (const [nome, valor] of Object.entries(campos)) dados.set(nome, valor);
  return new Request('https://painel.test/api/painel/zernio', { method: 'POST', body: dados });
};
const destino = (r: Response) => new URL(r.headers.get('location')!);

beforeEach(() => {
  m.logado = true;
  m.chave = 'chave-do-espaco-dela';
  m.amarracoes = [PELA_META];
  m.salvas.length = 0;
});

describe('a tela, na linha de cada conta amarrada', () => {
  it('conta presa na porta da Meta ganha o botão, com o id dela na Zernio', async () => {
    const html = await tela();

    expect(html).toContain('Passar esta conta para a Zernio');
    expect(html).toContain('value="trocar-porta"');
    expect(html).toContain('value="acc_zern_dri"');
  });

  it('diz o que a troca custa antes de ela clicar', async () => {
    // O token da Meta guardado na conta é substituído pela marca da Zernio. Quem
    // clicar sem saber disso descobre depois, e o caminho de volta é colar o
    // token outra vez.
    const html = await tela();

    expect(html).toContain('token');
    expect(html).toContain('Conectar / reconectar conta');
  });

  it('conta que já fala pela Zernio não oferece o botão', async () => {
    m.amarracoes = [{ ...PELA_META, porta: 'zernio' }];

    expect(await tela()).not.toContain('Passar esta conta para a Zernio');
  });

  it('o recado de amarrar não afirma que a Meta está entregando', async () => {
    /*
     * A frase antiga dizia "uma conexão que está entregando". No painel da
     * Adriana isso era falso, e foi a frase que fez a conta parecer bem
     * conectada enquanto nada chegava.
     */
    const html = await tela('amarrado-ja-pela-meta');

    expect(html).toContain('Pronto');
    expect(html).toContain('continua');
    expect(html).not.toContain('está entregando');
    expect(html).toContain('Passar esta conta para a Zernio');
  });

  it('depois da troca, a tela diz a palavra e onde voltar', async () => {
    const html = await tela('porta-trocada');

    expect(html).toContain('Pronto');
    expect(html).toContain('Zernio');
  });
});

describe('a ação de trocar a porta', () => {
  it('passa a conta para a Zernio: marca no lugar do token, sem validade', async () => {
    const r = await POST(pedido({ acao: 'trocar-porta', conta: 'acc_zern_dri' }));

    expect(m.salvas).toEqual([
      ['17841400271562799', 'dri_conde_', 'zernio:acc_zern_dri', null, 'zernio'],
    ]);
    expect(destino(r).searchParams.get('zernio')).toBe('porta-trocada');
  });

  it('conta que não está amarrada neste painel não troca nada', async () => {
    const r = await POST(pedido({ acao: 'trocar-porta', conta: 'conta_de_outra_pessoa' }));

    expect(m.salvas).toHaveLength(0);
    expect(destino(r).searchParams.get('zernio')).toBe('porta-nao-trocada');
  });

  it('sem conexão de pé não troca: a conta ficaria sem porta nenhuma', async () => {
    m.chave = null;

    const r = await POST(pedido({ acao: 'trocar-porta', conta: 'acc_zern_dri' }));

    expect(m.salvas).toHaveLength(0);
    expect(destino(r).searchParams.get('zernio')).toBe('sem-chave');
  });

  it('quem não está logado vai para o login, e nada é trocado', async () => {
    m.logado = false;

    const r = await POST(pedido({ acao: 'trocar-porta', conta: 'acc_zern_dri' }));

    expect(destino(r).pathname).toBe('/login');
    expect(m.salvas).toHaveLength(0);
  });
});
