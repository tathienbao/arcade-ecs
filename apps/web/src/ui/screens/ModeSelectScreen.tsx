import { useNavigate } from "react-router-dom";

export function ModeSelectScreen() {
  const navigate = useNavigate();

  const handleSelect = (mode: string) => {
    navigate(`/matchmaking?mode=${mode}`);
  };

  return (
    <div style={styles.root}>
      <h2 style={styles.title}>Chọn chế độ</h2>
      <div style={styles.grid}>
        <button style={styles.card} onClick={() => handleSelect("ranked")}>
          <span style={styles.cardTitle}>Xếp hạng</span>
          <span style={styles.cardDesc}>Thi đấu ELO, leo bảng</span>
        </button>
        <button style={styles.card} onClick={() => handleSelect("casual")}>
          <span style={styles.cardTitle}>Casual</span>
          <span style={styles.cardDesc}>Chơi vui, không mất điểm</span>
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    background: "#080612",
    color: "#EDE7FF",
    padding: 20,
  },
  title: { textAlign: "center", marginBottom: 24 },
  grid: { display: "grid", gap: 16, maxWidth: 400, margin: "0 auto" },
  card: {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(0,229,255,0.2)",
    borderRadius: 12,
    padding: 20,
    cursor: "pointer",
    textAlign: "left",
  },
  cardTitle: { display: "block", fontSize: 18, fontWeight: 600 },
  cardDesc: { display: "block", fontSize: 14, opacity: 0.7, marginTop: 4 },
};
