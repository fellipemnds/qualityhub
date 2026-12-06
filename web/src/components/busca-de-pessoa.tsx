import { useState } from "react";
import { type ListarPessoasPapel, useListarPessoas } from "@/api/gerado";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { nomeDeChamada } from "@/lib/pessoa";

export type Pessoa = {
    id: string;
    nome: string;
    apelido?: string | null;
    foto?: string | null;
    setor: { nome: string };
};

// A busca de uma pessoa pelo nome (GET /pessoas), com os 8 primeiros resultados. Quem está em "fora" não aparece; o
// papel, quando vem, restringe a busca (o aprovador precisa ter o papel APROVADOR, RN-18)
export function BuscaDePessoa({
    id,
    rotulo,
    papel,
    fora,
    aoEscolher,
}: {
    id: string;
    rotulo: string;
    papel?: ListarPessoasPapel;
    fora: (string | undefined)[];
    aoEscolher: (pessoa: Pessoa) => void;
}) {
    const [busca, setBusca] = useState("");
    const termo = busca.trim();
    const pessoas = useListarPessoas({ busca: termo, papel, limit: 8 }, { query: { enabled: termo.length > 0 } });
    const resultados =
        pessoas.data?.status === 200 ? pessoas.data.data.itensDaPagina.filter((p) => !fora.includes(p.id)) : [];

    return (
        <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{rotulo}</Label>
            <Input
                id={id}
                type="search"
                placeholder="Nome da pessoa"
                autoComplete="off"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
            />
            {termo && (
                <ul className="flex flex-col rounded-lg border" aria-label="Pessoas encontradas">
                    {pessoas.isPending ? (
                        <li className="px-3 py-2 text-sm text-muted-foreground">Buscando…</li>
                    ) : resultados.length === 0 ? (
                        <li className="px-3 py-2 text-sm text-muted-foreground">Ninguém com “{termo}”.</li>
                    ) : (
                        resultados.map((pessoa) => (
                            <li key={pessoa.id}>
                                <button
                                    type="button"
                                    className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                                    onClick={() => {
                                        aoEscolher(pessoa);
                                        setBusca("");
                                    }}
                                >
                                    <span className="font-medium">{nomeDeChamada(pessoa)}</span>
                                    <span className="text-muted-foreground">
                                        {pessoa.apelido ? `${pessoa.nome} · ${pessoa.setor.nome}` : pessoa.setor.nome}
                                    </span>
                                </button>
                            </li>
                        ))
                    )}
                </ul>
            )}
        </div>
    );
}
