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
      occurred_date:
        form.occurred_date || new Date().toISOString().split("T")[0],
    };

    try {
      if (editingId) {
        await api.put(`/transactions/${editingId}`, payload);
        setEditingId(null);
      } else {
        await api.post("/transactions", payload);
      }

      setForm({
        amount: "",
        type: "EXPENSE",
        category: "",
        description: "",
        occurred_date: "",
      });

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
    <div style={{ padding: "24px" }}>
      <h2>Transactions</h2>

      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="number"
          name="amount"
          placeholder="Amount"
          value={form.amount}
          onChange={handleChange}
        />

        <select name="type" value={form.type} onChange={handleChange}>
          <option value="EXPENSE">Expense</option>
          <option value="INCOME">Income</option>
        </select>

        <select name="category" value={form.category} onChange={handleChange}>
          <option value="">Select category</option>
          <option value="food">Food</option>
          <option value="bills">Bills</option>
          <option value="travel">Travel</option>
          <option value="salary">Salary</option>
          <option value="other">Other</option>
        </select>

        <input
          name="description"
          placeholder="Description (optional)"
          value={form.description}
          onChange={handleChange}
        />

        <input
          type="date"
          name="occurred_date"
          value={form.occurred_date}
          onChange={handleChange}
        />

        <button type="submit">
          {editingId ? "Update" : "Add Transaction"}
        </button>
      </form>

      <table style={styles.table}>
        <thead>
          <tr>
            <th>Type</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Description</th> {/* 👈 ADD */}
            <th>Date</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td style={{ color: t.type === "INCOME" ? "green" : "red" }}>
                {t.type}
              </td>
              <td>{t.category}</td>
              <td>₹ {t.amount}</td>
              <td>
                {t.description || "-"} {/* 👈 SHOW DESCRIPTION */}
              </td>

              <td>{new Date(t.occurred_at).toLocaleString()}</td>
              <td>
                <button onClick={() => startEdit(t)}>Edit</button>
                <button onClick={() => deleteTransaction(t.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles = {
  form: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: "10px",
    marginBottom: "24px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
};

export default Transactions;
