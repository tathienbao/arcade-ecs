import { Link } from "react-router-dom";

export function LandingScreen() {
  return (
    <div style={styles.root}>
      <h1 style={styles.logo}>Ricochet Rivals</h1>
      <p style={styles.tagline}>Đối kháng 1v1 · Nảy góc · Ghi điểm</p>
      <div style={styles.actions}>
        <Link to="/play" style={styles.primaryBtn}>
          Chơi ngay
        </Link>
        <Link to="/profile" style={styles.secondaryBtn}>
          Hồ sơ
        </Link>
        <Link to="/leaderboard" style={styles.secondaryBtn}>
          Xếp hạng
        </Link>
      </div>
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
    padding: 20,
  },
  logo: { fontSize: 36, margin: 0, textShadow: "0 0 20px rgba(0,229,255,0.4)" },
  tagline: { opacity: 0.8, marginTop: 8 },
  actions: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    marginTop: 32,
    width: "min(320px, 90vw)",
  },
  primaryBtn: {
    background: "linear-gradient(90deg,#00E5FF,#FF4DFF)",
    color: "#0A0616",
    padding: "14px 20px",
    borderRadius: 12,
    textAlign: "center",
    fontWeight: 700,
    textDecoration: "none",
  },
  secondaryBtn: {
    background: "rgba(255,255,255,0.06)",
    color: "#EDE7FF",
    padding: "14px 20px",
    borderRadius: 12,
    textAlign: "center",
    textDecoration: "none",
    border: "1px solid rgba(0,229,255,0.2)",
  },
};
