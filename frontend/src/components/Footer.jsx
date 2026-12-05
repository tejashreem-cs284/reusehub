export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <strong>♻️ ReUseHub</strong>
          <p className="muted small">Give products a second life. Supports UN SDG 12: Responsible Consumption and Production.</p>
        </div>
        <small className="muted">© {new Date().getFullYear()} ReUseHub</small>
      </div>
    </footer>
  )
}
