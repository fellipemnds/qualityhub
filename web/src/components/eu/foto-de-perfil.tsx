import { useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { type BuscarEu200, getBuscarEuQueryKey, removerMinhaFoto, trocarMinhaFoto } from "@/api/gerado";
import { Confirmar, type PedidoDeConfirmacao } from "@/components/confirmar";
import { ListaDoQueFalta } from "@/components/lista-do-que-falta";
import { AvatarDaPessoa } from "@/components/shell/avatar-da-pessoa";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useAcao } from "@/lib/acao";
import { recortarFoto } from "@/lib/foto";

// A foto na tela Eu (RN-53, sem aprovação): escolher, enquadrar no círculo (react-easy-crop), e o navegador manda o
// recorte de 512 px em JPEG. Remover pede confirmação
export function FotoDePerfil({ eu }: { eu: BuscarEu200 }) {
    const cache = useQueryClient();
    const entrada = useRef<HTMLInputElement>(null);
    const [arquivo, setArquivo] = useState<File | null>(null);
    const [endereco, setEndereco] = useState<string | null>(null);
    const [posicao, setPosicao] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [area, setArea] = useState<Area | null>(null);
    const [salvando, setSalvando] = useState(false);
    const [confirmacao, setConfirmacao] = useState<PedidoDeConfirmacao | null>(null);
    const { recusa, executar, limparRecusa } = useAcao(() =>
        cache.invalidateQueries({ queryKey: getBuscarEuQueryKey() }),
    );

    // O endereço local da imagem escolhida, liberado quando ela sai
    useEffect(() => {
        if (!arquivo) return;
        const url = URL.createObjectURL(arquivo);
        setEndereco(url);
        return () => URL.revokeObjectURL(url);
    }, [arquivo]);

    function fechar() {
        setArquivo(null);
        setEndereco(null);
        setZoom(1);
        setPosicao({ x: 0, y: 0 });
    }

    async function salvar() {
        if (!arquivo || !area) return;
        setSalvando(true);
        try {
            const foto = await recortarFoto(arquivo, area);
            const deu = await executar(() =>
                trocarMinhaFoto({ body: foto, headers: { "content-type": "application/octet-stream" } }),
            );
            if (deu) fechar();
        } catch {
            fechar();
        } finally {
            setSalvando(false);
        }
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
                <AvatarDaPessoa pessoa={eu} className="size-16 text-lg" />
                <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" onClick={() => entrada.current?.click()}>
                        <Camera aria-hidden />
                        {eu.foto ? "Trocar a foto" : "Pôr uma foto"}
                    </Button>
                    {eu.foto && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() =>
                                setConfirmacao({
                                    titulo: "Remover a sua foto?",
                                    texto: "No lugar dela, voltam as iniciais do seu nome.",
                                    botao: "Remover",
                                    fazer: async () => {
                                        await executar(removerMinhaFoto);
                                    },
                                })
                            }
                        >
                            <Trash2 aria-hidden />
                            Remover
                        </Button>
                    )}
                </div>
                <input
                    ref={entrada}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden
                    onChange={(evento) => {
                        limparRecusa();
                        setArquivo(evento.target.files?.[0] ?? null);
                        evento.target.value = "";
                    }}
                />
            </div>
            {recusa && <ListaDoQueFalta status={recusa.status} corpo={recusa.corpo} />}

            <AlertDialog open={arquivo !== null} onOpenChange={(aberto) => !aberto && fechar()}>
                <AlertDialogContent className="data-[size=default]:sm:max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Enquadrar a foto</AlertDialogTitle>
                        <AlertDialogDescription>
                            Arraste a foto e use o zoom para deixar o rosto no círculo.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="relative h-72 overflow-hidden rounded-lg bg-muted">
                        {endereco && (
                            <Cropper
                                image={endereco}
                                crop={posicao}
                                zoom={zoom}
                                aspect={1}
                                cropShape="round"
                                showGrid={false}
                                onCropChange={setPosicao}
                                onZoomChange={setZoom}
                                onCropComplete={(_, pixels) => setArea(pixels)}
                            />
                        )}
                    </div>
                    <label className="flex items-center gap-3 text-sm">
                        Zoom
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.05}
                            value={zoom}
                            onChange={(evento) => setZoom(Number(evento.target.value))}
                            className="flex-1 accent-primary"
                        />
                    </label>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>
                        <Button type="button" disabled={salvando || !area} onClick={() => void salvar()}>
                            {salvando ? "Salvando…" : "Salvar a foto"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <Confirmar pedido={confirmacao} aoFechar={() => setConfirmacao(null)} />
        </div>
    );
}
