import { useSearchParams } from "react-router-dom";

export function MatchmakingScreen() {
  const [params] = useSearchParams();
  const mode = params.get("mode") || "casual";

  return (
    <div style={styles.root}>
      <div style={styles.spinner} />
      <p>Đang tìm đối thủ ({mode})...</p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    background: "#080612",
    color: "#EDE7FF",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  spinner: {
    width: 48,
    height: 48,
    border: "3px solid rgba(0,229,255,0.2)",
    borderTopColor: "#00E5FF",
    borderRadius: "50%",
    animation: "spin 1s linear infinite",
  },
};
