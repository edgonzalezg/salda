interface Props {
  label: string;
  tone?: 'paid' | 'pending' | 'error' | 'neutral' | 'dark';
}

export function StatusTag({ label, tone = 'neutral' }: Props) {
  return <span className={`status-tag status-tag--${tone}`}>{label}</span>;
}
