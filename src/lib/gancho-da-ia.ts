/**
 * Versao de quem nao tem IA — origem da substituicao declarada em
 * `distribuicao.json`. Ver `gancho-da-ia.ts`.
 *
 * O webhook chama isto depois de responder a Meta. Aqui nao ha o que chamar:
 * nem o MEUCHAT nem o Radar sem IA levam a pasta `src/lib/ia`. Fica a funcao
 * com o mesmo nome e a mesma assinatura, para que o webhook seja byte a byte
 * igual nos quatro pacotes.
 */
export async function iaResponde(): Promise<void> {}
/**
 * Ver `gancho-da-ia.ts`: sem IA, retomar as automações volta a ser só o que
 * sempre foi nesses pacotes — a conversa deixa de estar em atendimento humano, e
 * nenhuma resposta é escrita.
 */
export async function iaRetoma(_conversa: number): Promise<void> {}
/** Ver `gancho-da-ia.ts`: sem IA não há orientação para aplicar. */
export async function iaOrientada(_payload: unknown): Promise<void> {}
/**
 * Ver `gancho-da-ia.ts`: a integracao com o Muse so faz sentido com a IA de
 * produto, porque e ela que continua a conversa que o Muse abriu. Sem IA, o
 * disparo sairia e ninguem responderia.
 */
export async function museAtende(): Promise<void> {}
