/**
 * Versão de quem não tem Atendimento, origem da substituição declarada em
 * `distribuicao.json`. Ver `gancho-do-atendimento.ts`.
 *
 * A entrada da Zernio chama isto depois de resolver de qual conta do painel é a
 * entrega. Aqui não há o que chamar: o produto gratuito leva o conector da
 * Zernio e não leva a pasta `src/lib/inbox`. Fica a função com o mesmo nome e a
 * mesma assinatura, para o webhook ser byte a byte igual nos pacotes.
 */
import type { EntradaDaZernio } from './zernio/entrada';

export async function guardarNoAtendimento(
  _entrada: EntradaDaZernio,
  _igUserId: string,
): Promise<void> {}
