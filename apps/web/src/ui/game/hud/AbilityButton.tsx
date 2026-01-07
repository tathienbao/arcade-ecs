import "./AbilityButton.css";

interface AbilityButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "cyan" | "magenta";
}

export function AbilityButton({
  label,
  onClick,
  disabled = false,
  variant = "cyan",
}: AbilityButtonProps) {
  return (
    <button
      className={`ability-button ability-button--${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}
