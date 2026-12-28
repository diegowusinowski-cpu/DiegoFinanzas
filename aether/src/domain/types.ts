export type MovementType = 'expense' | 'income' | 'saving';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  kind: MovementType;
  archived: boolean;
  builtin: boolean;
}

export interface Movement {
  id: string;
  type: MovementType;
  /** Importe en centavos, siempre positivo. */
  amount: number;
  categoryId: string | null;
  /** Fecha local YYYY-MM-DD. */
  date: string;
  note: string;
  tags: string[];
  createdAt: string;
}

export type MovementInput = Omit<Movement, 'id' | 'createdAt'>;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export const TYPE_LABEL: Record<MovementType, string> = {
  expense: 'Gasto',
  income: 'Ingreso',
  saving: 'Ahorro',
};
