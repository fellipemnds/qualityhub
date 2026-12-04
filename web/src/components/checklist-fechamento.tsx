import { CircleCheck, CircleDashed } from "lucide-react";
import { useId } from "react";
import { Link } from "react-router";
import { type ChecklistFechamentoNC200Item, useChecklistFechamentoNC } from "@/api/gerado";
import { cn } from "@/lib/utils";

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

// O checklist de fechamento (fluxo-app.md, T-06 §4; 503:63847): os requisitos da RN-21 e os do envio numa lista só, os
// pontos de progresso e o caminho do que falta. Só com a NC aberta: é o que o "Enviar para fechamento" vai conferir.
// A página o põe em dois lugares (a lateral no computador, acima dos itens no celular): o id do título vem do useId
export function ChecklistFechamento({ ncId, className }: { ncId: string; className?: string }) {
    const titulo = useId();
    const checklist = useChecklistFechamentoNC(ncId);
    if (checklist.data?.status !== 200) return null;
    // Os itens primeiro, depois o envio, como a API manda os grupos
    const itens = [...checklist.data.data].sort((a, b) => (a.grupo === b.grupo ? 0 : a.grupo === "FILHOS" ? -1 : 1));
    const atendidos = itens.filter((i) => i.atendido).length;

    return (
        <section aria-labelledby={titulo} className={cn("rounded-xl border bg-card p-5 sm:p-6", className)}>
            <h2 id={titulo} className="text-lg font-semibold">
                Checklist de fechamento
            </h2>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                <span className="flex gap-1" aria-hidden>
                    {itens.map((i) => (
                        <span
                            key={i.requisito}
                            className={cn("h-1.5 w-3 rounded-full", i.atendido ? "bg-foreground" : "bg-muted")}
                        />
                    ))}
                </span>
                {atendidos} de {itens.length} atendidos
            </p>
            <ul className="mt-4 flex flex-col gap-3">
                {itens.map((item) => (
                    <li key={item.requisito} className="flex gap-2.5 text-sm">
                        {item.atendido ? (
                            <CircleCheck className="mt-0.5 size-4 shrink-0" aria-label="Atendido" />
                        ) : (
                            <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-label="Falta" />
                        )}
                        <div className="flex min-w-0 flex-col gap-1">
                            <span>{item.mensagem}</span>
                            {!item.atendido && <OndeResolver ncId={ncId} item={item} />}
                        </div>
                    </li>
                ))}
            </ul>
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
