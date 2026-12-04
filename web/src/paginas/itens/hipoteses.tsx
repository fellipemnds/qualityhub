import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { atualizarHipotese, type BuscarPorIdInvestigacao200, criarHipotese, excluirHipotese } from "@/api/gerado";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { TextoComLinks } from "@/components/texto-com-links";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAcao } from "@/lib/acao";
import { ROTULO } from "@/lib/rotulos";
import type { causasNumeradas } from "./a3";

type Hipotese = BuscarPorIdInvestigacao200["hipoteses"][number];
type Classificacao = keyof typeof ROTULO.hipotese;

// As hipóteses da A3 (L1): cada uma salva na hora pelas rotas dela, fora do Salvar da A3, como as contramedidas. A
// classificação vem depois de testar a hipótese, então nasce em branco e muda na própria linha. A causa do Ishikawa e
// o "como verificar" são obrigatórios desde a M6 (o envio da investigação exige os dois). O Editar abre os mesmos
// campos na linha; a causa que saiu do Ishikawa aparece em branco, para escolher de novo
export function Hipoteses({
    investigacaoId,
    hipoteses,
    causas,
    edita,
}: {
    investigacaoId: string;
    hipoteses: Hipotese[];
    causas: ReturnType<typeof causasNumeradas>;
    edita: boolean;
}) {
    const cache = useQueryClient();
    const { recusa, executar } = useAcao(() =>
        cache.invalidateQueries({
            // A investigação e o "o que falta" dela, que confere as hipóteses (B6)
            predicate: (q) =>
                [`/api/investigacoes/${investigacaoId}`, `/api/registros/${investigacaoId}/o-que-falta`].some((k) =>
                    String(q.queryKey[0]).startsWith(k),
                ),
        }),
    );
    const [editando, setEditando] = useState<string | null>(null);

    // O número guardado aponta para a causa de hoje: se o Ishikawa mudou, a causa pode não existir mais
    function daCausa(numero: number | null) {
        if (numero === null) return "Sem causa do Ishikawa";
        const achada = causas.find((c) => c.numero === numero);
        return achada ? `Causa ${numero} · ${achada.categoria}: ${achada.causa}` : `Causa ${numero}, fora do Ishikawa`;
    }

    return (
        <div className="flex flex-col gap-4">
            {hipoteses.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma hipótese.</p>
            ) : (
                <ol className="flex flex-col divide-y rounded-lg border">
                    {hipoteses.map((h, i) =>
                        editando === h.id ? (
                            <li key={h.id} className="p-3">
                                <CamposDaHipotese
                                    qual={`hipótese H${i + 1}`}
                                    rotuloDaDescricao={`Hipótese H${i + 1}`}
                                    inicial={h}
                                    causas={causas}
                                    acao="Salvar hipótese"
                                    aoCancelar={() => setEditando(null)}
                                    aoSalvar={async (campos) => {
                                        const ok = await executar(() => atualizarHipotese(h.id, campos));
                                        if (ok) setEditando(null);
                                        return ok;
                                    }}
                                />
                            </li>
                        ) : (
                            <li key={h.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:gap-4">
                                <div className="flex min-w-0 flex-1 gap-3">
                                    <span className="text-sm font-medium tabular-nums">H{i + 1}</span>
                                    <div className="flex min-w-0 flex-col gap-0.5">
                                        <p className="text-sm break-words whitespace-pre-line">
                                            <TextoComLinks texto={h.descricao ?? "—"} />
                                        </p>
                                        <p className="text-xs text-muted-foreground">{daCausa(h.numeroIshikawa)}</p>
                                        <p className="text-xs break-words whitespace-pre-line text-muted-foreground">
                                            Como verificar: <TextoComLinks texto={h.comoVerificar ?? "—"} />
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 pl-8 sm:pl-0">
                                    {edita ? (
                                        <>
                                            <Select
                                                value={h.classificacao ?? ""}
                                                onValueChange={(valor) =>
                                                    void executar(() =>
                                                        atualizarHipotese(h.id, {
                                                            classificacao: valor as Classificacao,
                                                        }),
                                                    )
                                                }
                                            >
                                                <SelectTrigger
                                                    className="w-full sm:w-48"
                                                    aria-label={`Classificação da hipótese H${i + 1}`}
                                                >
                                                    <SelectValue placeholder="A classificar" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {Object.entries(ROTULO.hipotese).map(([chave, rotulo]) => (
                                                        <SelectItem key={chave} value={chave}>
                                                            {rotulo}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                aria-label={`Editar a hipótese H${i + 1}`}
                                                onClick={() => setEditando(h.id)}
                                            >
                                                <Pencil aria-hidden />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                aria-label={`Apagar a hipótese H${i + 1}`}
                                                onClick={() => void executar(() => excluirHipotese(h.id))}
                                            >
                                                <X aria-hidden />
                                            </Button>
                                        </>
                                    ) : (
                                        <span className="text-sm text-muted-foreground">
                                            {h.classificacao ? ROTULO.hipotese[h.classificacao] : "A classificar"}
                                        </span>
                                    )}
                                </div>
                            </li>
                        ),
                    )}
                </ol>
            )}

            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}

            {edita && (
                <div className="rounded-lg border border-dashed p-3">
                    <CamposDaHipotese
                        qual="nova hipótese"
                        rotuloDaDescricao="Nova hipótese"
                        causas={causas}
                        acao="Adicionar hipótese"
                        aoSalvar={(campos) => executar(() => criarHipotese(investigacaoId, campos))}
                    />
                </div>
            )}
        </div>
    );
}

type Campos = { descricao: string; numeroIshikawa: number; comoVerificar: string };

// Os campos de criar e de editar. Um div, não um form: a A3 já está dentro do form da página, e o envio subiria até o
// Salvar dela
function CamposDaHipotese({
    qual,
    rotuloDaDescricao,
    inicial,
    causas,
    acao,
    aoSalvar,
    aoCancelar,
}: {
    qual: string;
    rotuloDaDescricao: string;
    inicial?: Hipotese;
    causas: ReturnType<typeof causasNumeradas>;
    acao: string;
    aoSalvar: (campos: Campos) => Promise<boolean>;
    aoCancelar?: () => void;
}) {
    const causaQueExiste = causas.some((c) => c.numero === inicial?.numeroIshikawa);
    const [descricao, setDescricao] = useState(inicial?.descricao ?? "");
    const [causa, setCausa] = useState(causaQueExiste ? String(inicial?.numeroIshikawa) : "");
    const [comoVerificar, setComoVerificar] = useState(inicial?.comoVerificar ?? "");

    async function salvar() {
        const ok = await aoSalvar({
            descricao: descricao.trim(),
            numeroIshikawa: Number(causa),
            comoVerificar: comoVerificar.trim(),
        });
        if (ok && !inicial) {
            setDescricao("");
            setCausa("");
            setComoVerificar("");
        }
    }

    return (
        <div className="flex flex-col gap-2">
            <Textarea
                aria-label={rotuloDaDescricao}
                placeholder="A hipótese: o que pode ter provocado o problema"
                rows={2}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
            />
            <Textarea
                aria-label={`Como verificar a ${qual}`}
                placeholder="Como verificar: o teste que confirma ou descarta a hipótese"
                rows={2}
                value={comoVerificar}
                onChange={(e) => setComoVerificar(e.target.value)}
            />
            {causas.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    Toda hipótese parte de uma causa do Ishikawa: preencha o Ishikawa e salve antes.
                </p>
            )}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Select value={causa} onValueChange={setCausa} disabled={causas.length === 0}>
                    <SelectTrigger className="w-full sm:flex-1" aria-label={`Causa do Ishikawa da ${qual}`}>
                        <SelectValue placeholder="A causa do Ishikawa" />
                    </SelectTrigger>
                    <SelectContent>
                        {causas.map((c) => (
                            <SelectItem key={c.numero} value={String(c.numero)}>
                                {c.numero} · {c.categoria}: {c.causa}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Button
                    type="button"
                    variant="outline"
                    disabled={!descricao.trim() || !causa || !comoVerificar.trim()}
                    onClick={() => void salvar()}
                >
                    {!inicial && <Plus aria-hidden />}
                    {acao}
                </Button>
                {aoCancelar && (
                    <Button type="button" variant="ghost" onClick={aoCancelar}>
                        Cancelar
                    </Button>
                )}
            </div>
        </div>
    );
}
