export function ProfileScreen() {
  return (
    <div style={styles.root}>
      <h2>Hồ sơ người chơi</h2>
      <p style={{ opacity: 0.7 }}>Đang phát triển...</p>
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
};
