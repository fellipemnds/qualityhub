import { useQueryClient } from "@tanstack/react-query";
import { Camera, FileText, Paperclip, RotateCw, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { enviarAnexo, type ListarAnexos200ItensDaPaginaItem, removerAnexo, useListarAnexos } from "@/api/gerado";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { recusaAntesDeEnviar, TIPOS_ACEITOS, tamanhoNaTela } from "@/lib/anexos";
import { explicarErro } from "@/lib/erros";
import { nomeDeChamada } from "@/lib/pessoa";

type Anexo = ListarAnexos200ItensDaPaginaItem;
// O "tentar de novo" só aparece quando a rede caiu: a recusa do servidor (tipo, tamanho) não muda com outra tentativa
type Envio = { chave: number; arquivo: File; situacao: "enviando" | "falhou"; erro?: string; podeTentar?: boolean };

// Quantas vezes o envio tenta sozinho quando a rede cai, e a espera antes de cada nova tentativa: o sinal fraco do chão
// de fábrica (changelog, "Anexos opcionais") não pode exigir que a pessoa reenvie na mão
const ESPERAS_MS = [1000, 3000, 8000];
const esperar = (ms: number) => new Promise((pronto) => setTimeout(pronto, ms));

// A fila dos envios de um item: cada arquivo sobe numa requisição própria, com nova tentativa, sem segurar o resto da
// página. Fora da SecaoAnexos para a área de arrastar da Execução (516:71589) mandar para a mesma fila que o cartão mostra
export function useEnviosDeAnexos(registroId: string) {
    const cache = useQueryClient();
    const [envios, setEnvios] = useState<Envio[]>([]);
    const proximaChave = useRef(0);

    const recarregar = () => cache.invalidateQueries({ queryKey: [`/api/registros/${registroId}/anexos`] });

    const mudarEnvio = (chave: number, mudanca: Partial<Envio> | null) =>
        setEnvios((atuais) =>
            mudanca === null
                ? atuais.filter((e) => e.chave !== chave)
                : atuais.map((e) => (e.chave === chave ? { ...e, ...mudanca } : e)),
        );

    async function enviar(chave: number, arquivo: File) {
        mudarEnvio(chave, { situacao: "enviando", erro: undefined, podeTentar: false });
        for (let tentativa = 0; ; tentativa++) {
            try {
                const resposta = await enviarAnexo(
                    registroId,
                    { nome: arquivo.name || "foto.jpg" },
                    { body: arquivo, headers: { "content-type": "application/octet-stream" } },
                );
                if (resposta.status === 201) {
                    mudarEnvio(chave, null);
                    await recarregar();
                } else {
                    // O servidor recusou (tipo, tamanho, permissão): tentar de novo não muda a resposta
                    mudarEnvio(chave, {
                        situacao: "falhou",
                        erro: explicarErro(resposta.status, resposta.data).titulo,
                    });
                }
                return;
            } catch {
                const espera = ESPERAS_MS[tentativa];
                if (espera === undefined) {
                    mudarEnvio(chave, {
                        situacao: "falhou",
                        erro: "A conexão caiu. Tente de novo quando o sinal voltar.",
                        podeTentar: true,
                    });
                    return;
                }
                await esperar(espera);
            }
        }
    }

    function escolher(lista: FileList | null) {
        for (const arquivo of Array.from(lista ?? [])) {
            const chave = proximaChave.current++;
            const recusada = recusaAntesDeEnviar(arquivo);
            setEnvios((atuais) => [
                ...atuais,
                { chave, arquivo, situacao: recusada ? "falhou" : "enviando", erro: recusada ?? undefined },
            ]);
            if (!recusada) void enviar(chave, arquivo);
        }
    }

    return { envios, escolher, enviar, mudarEnvio };
}

export type FilaDeEnvios = ReturnType<typeof useEnviosDeAnexos>;

// Os anexos de um item (TRD §8), na página dele: a lista para quem vê, o enviar e o remover para quem preenche. `fila`
// é a de fora, quando outra parte da página também envia (a Execução da Ação Corretiva); sem ela, a do cartão
export function SecaoAnexos({ registroId, edita, fila }: { registroId: string; edita: boolean; fila?: FilaDeEnvios }) {
    const cache = useQueryClient();
    // shortcut: os 100 primeiros anexos, sem o "Carregar mais"; passa disso só se um item juntar mais de 100 arquivos
    const anexos = useListarAnexos(registroId, { limit: 100 });
    const propria = useEnviosDeAnexos(registroId);
    const { envios, escolher, enviar, mudarEnvio } = fila ?? propria;
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);
    const arquivos = useRef<HTMLInputElement>(null);
    const camera = useRef<HTMLInputElement>(null);

    const recarregar = () => cache.invalidateQueries({ queryKey: [`/api/registros/${registroId}/anexos`] });
    const { recusa, executar } = useAcao(recarregar);

    function pedirRemocao(anexo: Anexo) {
        setConfirmacao({
            titulo: `Remover ${anexo.nomeOriginal}?`,
            texto: "O arquivo sai do item. Não dá para desfazer.",
            botao: "Remover",
            fazer: async () => {
                await executar(() => removerAnexo(anexo.id));
            },
        });
    }

    const lista = anexos.data?.status === 200 ? anexos.data.data.itensDaPagina : [];

    return (
        <section aria-labelledby={`anexos-${registroId}`} className="rounded-xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id={`anexos-${registroId}`} className="text-lg font-semibold">
                    Anexos
                </h2>
                {edita && (
                    <div className="flex gap-2">
                        {/* No celular, a câmera direto; no computador, o capture não faz nada, e o botão some */}
                        <Button
                            type="button"
                            variant="outline"
                            className="sm:hidden"
                            onClick={() => camera.current?.click()}
                        >
                            <Camera aria-hidden="true" />
                            Tirar foto
                        </Button>
                        <Button type="button" variant="outline" onClick={() => arquivos.current?.click()}>
                            <Paperclip aria-hidden="true" />
                            Anexar arquivo
                        </Button>
                        <input
                            ref={camera}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            hidden
                            onChange={(e) => {
                                escolher(e.target.files);
                                e.target.value = "";
                            }}
                        />
                        <input
                            ref={arquivos}
                            type="file"
                            accept={TIPOS_ACEITOS}
                            multiple
                            hidden
                            onChange={(e) => {
                                escolher(e.target.files);
                                e.target.value = "";
                            }}
                        />
                    </div>
                )}
            </div>

            {recusa && (
                <div className="mt-4">
                    <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />
                </div>
            )}

            {envios.length > 0 && (
                <ul className="mt-4 flex flex-col gap-2" aria-label="Envios">
                    {envios.map((envio) => (
                        <li
                            key={envio.chave}
                            className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm"
                        >
                            <span className="min-w-0 flex-1 truncate">{envio.arquivo.name}</span>
                            {envio.situacao === "enviando" ? (
                                <span role="status" className="text-muted-foreground">
                                    Enviando…
                                </span>
                            ) : (
                                <>
                                    <span role="alert" className="text-destructive">
                                        {envio.erro}
                                    </span>
                                    {envio.podeTentar && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => void enviar(envio.chave, envio.arquivo)}
                                        >
                                            <RotateCw aria-hidden="true" />
                                            Tentar de novo
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => mudarEnvio(envio.chave, null)}
                                    >
                                        Dispensar
                                    </Button>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {anexos.isPending ? (
                <p className="mt-4 text-sm text-muted-foreground">Carregando…</p>
            ) : lista.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                    {edita ? "Nenhum anexo. Fotos e PDFs de até 10 MB." : "Nenhum anexo."}
                </p>
            ) : (
                <ul className="mt-4 grid gap-3 sm:grid-cols-2" aria-label="Anexos do item">
                    {lista.map((anexo) => (
                        <ItemDoAnexo
                            key={anexo.id}
                            anexo={anexo}
                            aoRemover={edita ? () => pedirRemocao(anexo) : undefined}
                        />
                    ))}
                </ul>
            )}

            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </section>
    );
}

function ItemDoAnexo({ anexo, aoRemover }: { anexo: Anexo; aoRemover?: () => void }) {
    const endereco = `/api/anexos/${anexo.id}`;
    const foto = anexo.tipoMime.startsWith("image/");
    const quando = new Date(anexo.enviadoEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

    return (
        <li className="flex min-w-0 items-center gap-3 rounded-lg border p-3">
            {/* A foto abre em outra aba, no tamanho dela; o PDF baixa (o servidor manda como attachment) */}
            <a href={endereco} target="_blank" rel="noopener" className="shrink-0">
                {foto ? (
                    <img
                        src={endereco}
                        alt={anexo.nomeOriginal}
                        loading="lazy"
                        className="size-14 rounded-md border object-cover"
                    />
                ) : (
                    <span className="flex size-14 items-center justify-center rounded-md border bg-muted">
                        <FileText aria-hidden="true" className="size-6 text-muted-foreground" />
                        <span className="sr-only">PDF</span>
                    </span>
                )}
            </a>
            <div className="min-w-0 flex-1 text-sm">
                <a
                    href={endereco}
                    target="_blank"
                    rel="noopener"
                    className="block truncate font-medium hover:underline"
                >
                    {anexo.nomeOriginal}
                </a>
                <p className="truncate text-muted-foreground">
                    {tamanhoNaTela(anexo.tamanhoBytes)} · {nomeDeChamada(anexo.enviadoPor)} · {quando}
                </p>
            </div>
            {aoRemover && (
                <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remover ${anexo.nomeOriginal}`}
                    onClick={aoRemover}
                >
                    <Trash2 aria-hidden="true" />
                </Button>
            )}
        </li>
    );
}

// A área de arrastar da Execução (516:71589): soltar ou clicar para escolher, para a mesma fila do cartão Anexos. É um
// botão (o teclado chega e abre o seletor); o arrastar é o atalho de quem usa o mouse
export function AreaDeArrastar({ fila, titulo }: { fila: FilaDeEnvios; titulo: string }) {
    const entrada = useRef<HTMLInputElement>(null);
    const [sobre, setSobre] = useState(false);
    return (
        <>
            <button
                type="button"
                onClick={() => entrada.current?.click()}
                onDragOver={(e) => {
                    e.preventDefault();
                    setSobre(true);
                }}
                onDragLeave={() => setSobre(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setSobre(false);
                    fila.escolher(e.dataTransfer.files);
                }}
                className={`flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed p-6 text-center text-sm hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-ring ${sobre ? "border-foreground bg-muted/50" : ""}`}
            >
                <Upload aria-hidden="true" className="size-5" />
                <span className="font-medium">{titulo}</span>
                <span className="text-xs text-muted-foreground">
                    ou clique para escolher · JPEG, PNG, WebP ou PDF, até 10 MB
                </span>
            </button>
            <input
                ref={entrada}
                type="file"
                accept={TIPOS_ACEITOS}
                multiple
                hidden
                onChange={(e) => {
                    fila.escolher(e.target.files);
                    e.target.value = "";
                }}
            />
        </>
    );
}
