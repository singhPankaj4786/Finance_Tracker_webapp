import { useEffect, useState } from "react";
import api from "../api/api";

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    amount: "",
    type: "EXPENSE",
    category: "",
    description: "",
    occurred_date: "",
  });

  const fetchTransactions = () => {
    api
      .get("/transactions")
      .then((res) => setTransactions(res.data))
      .catch((err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          window.location.href = "/login";
        }
      });
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || form.amount <= 0) {
      alert("Amount must be positive");
      return;
    }
    if (!form.category) {
      alert("Select category");
      return;
    }

    const payload = {
      ...form,
      occurred_date: form.occurred_date || new Date().toISOString().split("T")[0],
    };

    try {
      if (editingId) {
        await api.put(`/transactions/${editingId}`, payload);
        setEditingId(null);
      } else {
        await api.post("/transactions", payload);
      }
      setForm({ amount: "", type: "EXPENSE", category: "", description: "", occurred_date: "" });
      fetchTransactions();
    } catch (err) {
      alert(err.response?.data?.detail || "Operation failed");
    }
  };

  const startEdit = (t) => {
    setEditingId(t.id);
    setForm({
      amount: t.amount,
      type: t.type,
      category: t.category,
      description: t.description || "",
      occurred_date: t.occurred_at.split("T")[0],
    });
  };

  const deleteTransaction = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    await api.delete(`/transactions/${id}`);
    fetchTransactions();
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h2 style={styles.title}>Financial Transactions</h2>
        <p style={styles.subtitle}>Track your income and expenses easily</p>
      </header>

      <section style={styles.card}>
        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.inputGroup}>
            <label style={styles.label}>Amount</label>
            <input type="number" name="amount" placeholder="0.00" style={styles.input} value={form.amount} onChange={handleChange} />
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Type</label>
            <select name="type" style={styles.input} value={form.type} onChange={handleChange}>
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Category</label>
            <select name="category" style={styles.input} value={form.category} onChange={handleChange}>
              <option value="">Select</option>
              <option value="food">Food</option>
              <option value="bills">Bills</option>
              <option value="travel">Travel</option>
              <option value="salary">Salary</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div style={styles.inputGroup}>
            <label style={styles.label}>Date</label>
            <input type="date" name="occurred_date" style={styles.input} value={form.occurred_date} onChange={handleChange} />
          </div>

          <div style={{ ...styles.inputGroup, gridColumn: "span 2" }}>
            <label style={styles.label}>Description</label>
            <input name="description" placeholder="Optional notes..." style={styles.input} value={form.description} onChange={handleChange} />
          </div>

          <button type="submit" style={styles.submitBtn}>
            {editingId ? "Update Transaction" : "Add Transaction"}
          </button>
        </form>
      </section>

      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.tableHeaderRow}>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Category</th>
              <th style={styles.th}>Amount</th>
              <th style={styles.th}>Description</th>
              <th style={styles.th}>Date</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} style={styles.tableRow}>
                <td style={styles.td}>
                  <span style={t.type === "INCOME" ? styles.badgeIncome : styles.badgeExpense}>
                    {t.type}
                  </span>
                </td>
                <td style={styles.td}>{t.category}</td>
                <td style={{ ...styles.td, fontWeight: "600" }}>₹ {t.amount}</td>
                <td style={{ ...styles.td, color: "#666", fontSize: "14px" }}>{t.description || "-"}</td>
                <td style={styles.td}>{new Date(t.occurred_at).toLocaleDateString()}</td>
                <td style={styles.td}>
                  <button onClick={() => startEdit(t)} style={styles.editBtn}>Edit</button>
                  <button onClick={() => deleteTransaction(t.id)} style={styles.deleteBtn}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: "40px",
    backgroundColor: "#f8f9fa",
    minHeight: "100vh",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
  },
  header: { marginBottom: "30px" },
  title: { margin: 0, color: "#2d3436", fontSize: "28px" },
  subtitle: { margin: "5px 0 0", color: "#636e72" },
  card: {
    backgroundColor: "#fff",
    padding: "24px",
    borderRadius: "12px",
    boxShadow: "0 4px 6px rgba(0,0,0,0.05)",
    marginBottom: "30px",
  },
  form: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: "15px",
    alignItems: "end",
  },
  inputGroup: { display: "flex", flexDirection: "column", gap: "5px" },
  label: { fontSize: "12px", fontWeight: "600", color: "#636e72", textTransform: "uppercase" },
  input: {
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #dfe6e9",
    fontSize: "14px",
    outline: "none",
  },
  submitBtn: {
    gridColumn: "span 6",
    padding: "12px",
    backgroundColor: "#00b894",
    color: "white",
    border: "none",
    borderRadius: "6px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "10px",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px", borderBottom: "2px solid #f1f2f6", color: "#2d3436", fontSize: "14px" },
  td: { padding: "16px 12px", borderBottom: "1px solid #f1f2f6" },
  badgeIncome: { backgroundColor: "#e6fffb", color: "#00b894", padding: "4px 8px", borderRadius: "4px", fontSize: "12px", fontWeight: "700" },
  badgeExpense: { backgroundColor: "#fff5f5", color: "#ff7675", padding: "4px 8px", borderRadius: "4px", fontSize: "12px", fontWeight: "700" },
  editBtn: { marginRight: "8px", padding: "6px 12px", borderRadius: "4px", border: "1px solid #0984e3", color: "#0984e3", background: "none", cursor: "pointer" },
  deleteBtn: { padding: "6px 12px", borderRadius: "4px", border: "1px solid #d63031", color: "#d63031", background: "none", cursor: "pointer" },
};

export default Transactions;