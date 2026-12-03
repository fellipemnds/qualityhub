import { Building2, ChartColumn, ClipboardList, ListChecks, type LucideIcon, Users } from "lucide-react";
import type { Tela } from "@/lib/destinos";

// O ícone de cada destino, igual na doca e na barra do celular
export const ICONE_DA_TELA: Record<Tela, LucideIcon> = {
    PENDENCIAS: ListChecks,
    NCS: ClipboardList,
    RELATORIOS: ChartColumn,
    USUARIOS: Users,
    SETORES: Building2,
};
