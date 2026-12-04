import { Check, X } from "lucide-react";
import { Link } from "react-router";
import { type ChecklistFechamentoNC200Item, useChecklistFechamentoNC } from "@/api/gerado";

type Requisito = ChecklistFechamentoNC200Item["requisito"];

// Onde se resolve cada requisito: os itens pendentes abrem a página deles (T-07); o envio leva ao campo ou ao painel
const PAGINA_DO_PENDENTE: Partial<Record<Requisito, string>> = {
    CLASSIFICACAO_FECHADA: "/classificacoes",
    INVESTIGACOES_FECHADAS: "/investigacoes",
    CONTENCOES_RESOLVIDAS: "/contencoes",
};
// Sem item pendente a abrir (nenhuma classificação, nenhuma investigação), o caminho é o cartão dos itens
const ANCORA: Record<Requisito, { href: (ncId: string) => string; rotulo: string }> = {
    CLASSIFICACAO_FECHADA: { href: () => "#titulo-itens", rotulo: "Ir para os itens" },
    INVESTIGACOES_FECHADAS: { href: () => "#titulo-itens", rotulo: "Ir para os itens" },
    CONTENCOES_RESOLVIDAS: { href: () => "#titulo-itens", rotulo: "Ir para os itens" },
    RISCOS_REVISADOS: { href: () => "#riscosRevisados", rotulo: "Ir para o campo" },
    MUDANCAS_SGQ: { href: () => "#mudancasSGQ", rotulo: "Ir para o campo" },
    APROVADOR_DEFINIDO: { href: (ncId) => `#atribuicoes-${ncId}`, rotulo: "Ir para as atribuições" },
};

// O checklist de fechamento (fluxo-app.md, T-06 §4): os requisitos da RN-21 e os do envio, cada um atendido ou não,
// com o caminho do que falta. Só com a NC aberta: é o que o "Enviar para fechamento" vai conferir
export function ChecklistFechamento({ ncId }: { ncId: string }) {
    const checklist = useChecklistFechamentoNC(ncId);
    if (checklist.data?.status !== 200) return null;
    const itens = checklist.data.data;
    const grupos = [
        { titulo: "Os itens", itens: itens.filter((i) => i.grupo === "FILHOS") },
        { titulo: "O envio", itens: itens.filter((i) => i.grupo === "ENVIO") },
    ];
    const faltam = itens.filter((i) => !i.atendido).length;

    return (
        <section aria-labelledby="titulo-checklist" className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="titulo-checklist" className="text-lg font-semibold">
                    Checklist de fechamento
                </h2>
                <p className="text-sm text-muted-foreground">
                    {faltam === 0 ? "Tudo pronto para enviar." : `Falta${faltam > 1 ? "m" : ""} ${faltam}.`}
                </p>
            </div>
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
                {grupos.map((grupo) => (
                    <div key={grupo.titulo}>
                        <h3 className="text-sm font-medium text-muted-foreground">{grupo.titulo}</h3>
                        <ul className="mt-2 flex flex-col gap-2.5">
                            {grupo.itens.map((item) => (
                                <li key={item.requisito} className="flex gap-2.5 text-sm">
                                    {item.atendido ? (
                                        <Check className="mt-0.5 size-4 shrink-0" aria-label="Atendido" />
                                    ) : (
                                        <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Falta" />
                                    )}
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <span className={item.atendido ? "text-muted-foreground" : undefined}>
                                            {item.mensagem}
                                        </span>
                                        {!item.atendido && <OndeResolver ncId={ncId} item={item} />}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </section>
    );
}

function OndeResolver({ ncId, item }: { ncId: string; item: ChecklistFechamentoNC200Item }) {
    const pagina = PAGINA_DO_PENDENTE[item.requisito];
    const ancora = ANCORA[item.requisito];
    const classe = "text-sm underline underline-offset-4 hover:text-foreground text-muted-foreground";
    if (pagina && item.pendentes.length > 0) {
        return (
            <span className="flex flex-wrap gap-x-3 gap-y-1">
                {item.pendentes.map((p) => (
                    <Link key={p.id} to={`${pagina}/${p.id}`} className={classe}>
                        {p.codigo ?? "Rascunho"}
                    </Link>
                ))}
            </span>
        );
    }
    return (
        <a href={ancora.href(ncId)} className={classe}>
            {ancora.rotulo}
        </a>
    );
}
