import { useEffect, useState } from "react";
import api from "../api/api";

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // --- Filter States ---
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const formatDateForInput = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getCurrentMonthRange = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: formatDateForInput(firstDay), end: formatDateForInput(lastDay) };
  };

  const [dateRange, setDateRange] = useState(getCurrentMonthRange());

  // --- Form State (For Edit Modal) ---
  const [form, setForm] = useState({
    amount: "",
    type: "EXPENSE",
    category: "",
    description: "",
    occurred_date: formatDateForInput(new Date()),
  });

  const fetchTransactions = (range = dateRange) => {
    api.get("/transactions", { 
      params: { start_date: range.start, end_date: range.end } 
    })
      .then((res) => setTransactions(res.data))
      .catch((err) => {
        if (err.response?.status === 401) window.location.href = "/login";
      });
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // --- Search & Filter Logic ---
  const filteredTransactions = transactions.filter((t) => {
    const matchesDescription = (t.description || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "ALL" || t.type === typeFilter;
    const matchesCategory = categoryFilter === "ALL" || t.category === categoryFilter;
    return matchesDescription && matchesType && matchesCategory;
  });

  const summary = filteredTransactions.reduce(
    (acc, curr) => {
      const amt = parseFloat(curr.amount);
      if (curr.type === "INCOME") acc.income += amt;
      else acc.expense += amt;
      acc.balance = acc.income - acc.expense;
      return acc;
    },
    { income: 0, expense: 0, balance: 0 }
  );

  const resetAll = () => {
    const defaultRange = getCurrentMonthRange();
    setSearchTerm("");
    setTypeFilter("ALL");
    setCategoryFilter("ALL");
    setDateRange(defaultRange);
    fetchTransactions(defaultRange);
  };

  // --- Modal Logic ---
  const openEditModal = (t) => {
    setEditingId(t.id);
    setForm({
      amount: t.amount,
      type: t.type,
      category: t.category,
      description: t.description || "",
      occurred_date: t.occurred_at.split("T")[0], // Extract YYYY-MM-DD for the input
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        // payload matches TransactionCreate schema
        const payload = {
          amount: parseFloat(form.amount),
          type: form.type,
          category: form.category,
          description: form.description,
          occurred_date: form.occurred_date
        };
        await api.put(`/transactions/${editingId}`, payload);
      }
      setIsModalOpen(false);
      setEditingId(null);
      fetchTransactions();
    } catch (err) {
      alert(err.response?.data?.detail || "Update failed");
    }
  };

  const deleteTransaction = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    await api.delete(`/transactions/${id}`);
    fetchTransactions();
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h2 style={styles.title}>Transactions</h2>
      </header>

      <section style={styles.filterCard}>
        <div style={styles.topFilterRow}>
          <input 
            type="text" 
            placeholder="Search description..." 
            style={styles.searchField}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select style={styles.selectField} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="ALL">All Types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
          </select>
          <select style={styles.selectField} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="ALL">All Categories</option>
            <option value="food">Food</option>
            <option value="bills">Bills</option>
            <option value="travel">Travel</option>
            <option value="salary">Salary</option>
            <option value="other">Other</option>
          </select>
          
          <div style={styles.datePickerGroup}>
            <input type="date" style={styles.dateInput} value={dateRange.start} onChange={(e) => setDateRange({...dateRange, start: e.target.value})} />
            <span style={styles.toLabel}>to</span>
            <input type="date" style={styles.dateInput} value={dateRange.end} onChange={(e) => setDateRange({...dateRange, end: e.target.value})} />
            <button onClick={() => fetchTransactions()} style={styles.applyBtn}>Apply</button>
          </div>

          <button onClick={resetAll} style={styles.resetBtn}>↺ Reset</button>
        </div>

        <div style={styles.summaryRow}>
          <div style={styles.miniSummary}>
            <div style={styles.summaryItem}>
              <span style={styles.sumLabel}>Income</span>
              <span style={{...styles.sumValue, color: '#00b894'}}>₹{summary.income.toFixed(2)}</span>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.sumLabel}>Expenses</span>
              <span style={{...styles.sumValue, color: '#ff7675'}}>₹{summary.expense.toFixed(2)}</span>
            </div>
            <div style={styles.summaryItem}>
              <span style={styles.sumLabel}>Net Balance</span>
              <span style={{...styles.sumValue, color: '#2d3436'}}>₹{summary.balance.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Category</th>
              <th style={styles.th}>Amount</th>
              <th style={styles.th}>Description</th>
              <th style={styles.th}>Date</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((t) => (
              <tr key={t.id}>
                <td style={styles.td}><span style={t.type === "INCOME" ? styles.badgeIncome : styles.badgeExpense}>{t.type}</span></td>
                <td style={styles.td}><span style={styles.tag}>{t.category}</span></td>
                <td style={{ ...styles.td, fontWeight: "600" }}>₹{parseFloat(t.amount).toFixed(2)}</td>
                <td style={styles.td}>{t.description}</td>
                <td style={styles.td}>{new Date(t.occurred_at).toLocaleDateString()}</td>
                <td style={styles.td}>
                  <button onClick={() => openEditModal(t)} style={styles.iconBtn}>Edit</button>
                  <button onClick={() => deleteTransaction(t.id)} style={{...styles.iconBtn, color: '#dc3545'}}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h3 style={{marginTop: 0}}>Edit Transaction</h3>
            <form onSubmit={handleSubmit} style={styles.modalForm}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Amount</label>
                <input type="number" step="0.01" style={styles.input} value={form.amount} onChange={(e)=>setForm({...form, amount: e.target.value})} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Type</label>
                <select style={styles.input} value={form.type} onChange={(e)=>setForm({...form, type: e.target.value})}>
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Income</option>
                </select>
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Category</label>
                <select style={styles.input} value={form.category} onChange={(e)=>setForm({...form, category: e.target.value})} required>
                  <option value="food">Food</option>
                  <option value="bills">Bills</option>
                  <option value="travel">Travel</option>
                  <option value="salary">Salary</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Date</label>
                <input type="date" style={styles.input} value={form.occurred_date} onChange={(e)=>setForm({...form, occurred_date: e.target.value})} />
              </div>
              <div style={{...styles.inputGroup, gridColumn: 'span 2'}}>
                <label style={styles.label}>Description</label>
                <input style={styles.input} value={form.description} onChange={(e)=>setForm({...form, description: e.target.value})} />
              </div>
              <div style={styles.modalActions}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={styles.cancelBtn}>Cancel</button>
                <button type="submit" style={styles.saveBtn}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { padding: "30px", backgroundColor: "#f8f9fa", minHeight: "100vh", fontFamily: "'Inter', sans-serif" },
  header: { marginBottom: "20px" },
  title: { fontSize: '26px', fontWeight: '800', color: '#1a1a1a' },
  filterCard: { backgroundColor: "#fff", padding: "20px", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", marginBottom: '25px' },
  topFilterRow: { display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap' },
  searchField: { flex: 2, padding: '10px 15px', borderRadius: '10px', border: '1px solid #e1e4e8', outline: 'none', backgroundColor: '#f9fafb', minWidth: '200px' },
  selectField: { flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #e1e4e8', backgroundColor: '#f9fafb', outline: 'none', cursor: 'pointer' },
  datePickerGroup: { display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#f9fafb', padding: '6px 12px', borderRadius: '10px', border: '1px solid #e1e4e8' },
  dateInput: { border: 'none', background: 'none', outline: 'none', fontSize: '13px', color: '#2d3436' },
  toLabel: { color: '#b2bec3', fontSize: '12px', fontWeight: 'bold' },
  applyBtn: { padding: '6px 12px', backgroundColor: '#2d3436', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' },
  resetBtn: { padding: '10px 15px', backgroundColor: '#ebf5ff', color: '#007bff', border: 'none', borderRadius: '10px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' },
  summaryRow: { borderTop: '1px solid #f1f2f6', paddingTop: '15px' },
  miniSummary: { display: 'flex', gap: '40px', justifyContent: 'flex-start' },
  summaryItem: { display: 'flex', flexDirection: 'column' },
  sumLabel: { fontSize: '10px', fontWeight: '700', color: '#b2bec3', textTransform: 'uppercase', letterSpacing: '0.5px' },
  sumValue: { fontSize: '18px', fontWeight: '800' },
  tableCard: { backgroundColor: "#fff", borderRadius: "16px", boxShadow: "0 4px 20px rgba(0,0,0,0.05)", overflow: 'hidden' },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px 15px", borderBottom: "2px solid #f1f2f6", color: "#b2bec3", fontSize: '11px', textTransform: 'uppercase' },
  td: { padding: "12px 15px", borderBottom: "1px solid #f1f2f6", fontSize: '14px' },
  badgeIncome: { backgroundColor: "#e6fffb", color: "#00b894", padding: "4px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: "bold" },
  badgeExpense: { backgroundColor: "#fff5f5", color: "#ff7675", padding: "4px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "bold" },
  tag: { backgroundColor: '#f1f2f6', color: '#636e72', padding: '3px 8px', borderRadius: '12px', fontSize: '11px' },
  iconBtn: { background: 'none', border: 'none', color: '#007bff', cursor: 'pointer', fontWeight: '600', fontSize: '13px', padding: '0 5px' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalContent: { backgroundColor: 'white', padding: '25px', borderRadius: '15px', width: '450px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' },
  modalForm: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '5px' },
  label: { fontSize: '12px', fontWeight: 'bold', color: '#2d3436' },
  input: { padding: '10px', borderRadius: '8px', border: '1px solid #dfe6e9', fontSize: '14px' },
  modalActions: { gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' },
  cancelBtn: { padding: '8px 16px', background: 'none', border: '1px solid #dfe6e9', borderRadius: '8px', cursor: 'pointer' },
  saveBtn: { padding: '8px 16px', backgroundColor: '#00b894', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }
};

export default Transactions;