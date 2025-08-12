import { useEffect, useState } from "react";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [sortBy, setSortBy] = useState("timeDate");
  const [sortOrder, setSortOrder] = useState("asc");

  // Form inputs
  const [username, setUsername] = useState("");
  const [orderType, setOrderType] = useState("");
  const [totalPrice, setTotalPrice] = useState(0);
  const [orderItems, setOrderItems] = useState([{ pizzaId: "", quantity: 1 }]);

  // Sorting handler
  const handleSortBy = (column) => {
    if (column === sortBy) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortOrder("asc");
    }
    setSortBy(column);
  };

  // Fetch orders with pagination, sorting, and page size
  const fetchOrders = (pageNumber, sortBy, sortOrder, pageSize) => {
    fetch("http://localhost:5186/graphql/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          query {
            orders(pageSize: ${pageSize}, pageNumber: ${pageNumber}, sortBy: "${sortBy}", sortOrder: "${sortOrder}") {
              orders {
                id
                userName
                orderType
                totalPrice
                timeDate
                orderItems {
                  pizzaId
                  quantity
                }
              }
              totalPages
            }
          }
        `,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setOrders(data.data.orders.orders);
        setTotalPages(data.data.orders.totalPages);
      })
      .catch((err) => console.error(err));
  };

  // Add new empty pizza item
  const addOrderItem = () => {
    setOrderItems([...orderItems, { pizzaId: "", quantity: 1 }]);
  };

  // Update pizzaId or quantity for a given index
  const updateOrderItem = (index, field, value) => {
    const itemsCopy = [...orderItems];
    itemsCopy[index][field] = value;
    setOrderItems(itemsCopy);
  };

  // Handle new order submission
  const addOrder = (e) => {
    e.preventDefault();
    const orderItemsInput = orderItems
      .map(
        (item) =>
          `{ pizzaId: ${item.pizzaId || 0}, quantity: ${item.quantity || 1} }`
      )
      .join(", ");

    fetch("http://localhost:5186/graphql/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `
          mutation {
            createOrder(input: {
              userName: "${username}",
              orderType: "${orderType}",
              totalPrice: ${totalPrice},
              orderItems: [${orderItemsInput}]
            }) {
              id
              userName
            }
          }
        `,
      }),
    })
      .then((res) => res.json())
      .then(() => {
        setUsername("");
        setOrderType("");
        setTotalPrice(0);
        setOrderItems([{ pizzaId: "", quantity: 1 }]);
        fetchOrders(currentPage, sortBy, sortOrder, pageSize);
      })
      .catch((err) => console.error(err));
  };

  // Update page size and reset page to 1
  const handlePageSizeChange = (e) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value > 0) {
      setPageSize(value);
      setCurrentPage(1);
    }
  };

  // Load orders when dependencies change
  useEffect(() => {
    fetchOrders(currentPage, sortBy, sortOrder, pageSize);
  }, [currentPage, sortBy, sortOrder, pageSize]);

  // Sorting arrow indicator
  const getSortArrow = (column) => {
    if (column !== sortBy) return null;
    return sortOrder === "asc" ? "▲" : "▼";
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.heading}>📦 Orders</h1>

      <div style={styles.topBar}>
        <label style={styles.pageSizeLabel}>
          Page Size:{" "}
          <input
            type="number"
            min="1"
            value={pageSize}
            onChange={handlePageSizeChange}
            style={styles.pageSizeInput}
          />
        </label>
      </div>

      <table style={styles.table}>
        <thead>
          <tr>
            <th
              style={styles.clickableHeader}
              onClick={() => handleSortBy("userName")}
            >
              User Name {getSortArrow("userName")}
            </th>
            <th
              style={styles.clickableHeader}
              onClick={() => handleSortBy("orderType")}
            >
              Order Type {getSortArrow("orderType")}
            </th>
            <th
              style={styles.clickableHeader}
              onClick={() => handleSortBy("totalPrice")}
            >
              Total Price {getSortArrow("totalPrice")}
            </th>
            <th
              style={styles.clickableHeader}
              onClick={() => handleSortBy("timeDate")}
            >
              Time Date {getSortArrow("timeDate")}
            </th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan="4" style={{ textAlign: "center" }}>
                No orders found.
              </td>
            </tr>
          ) : (
            orders.map((o) => (
              <tr key={o.id} style={styles.row}>
                <td style={styles.cell}>{o.userName}</td>
                <td style={styles.cell}>{o.orderType}</td>
                <td style={styles.cell}>${o.totalPrice?.toFixed(2)}</td>
                <td style={styles.cell}>
                  {new Date(o.timeDate).toLocaleString()}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div style={styles.pagination}>
        <button
          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
          disabled={currentPage === 1}
          style={styles.button}
        >
          ◀ Prev
        </button>
        <span style={styles.pageInfo}>
          {currentPage} / {totalPages}
        </span>
        <button
          onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
          disabled={currentPage === totalPages}
          style={styles.button}
        >
          Next ▶
        </button>
      </div>

      <form onSubmit={addOrder} style={styles.form}>
        <input
          type="text"
          placeholder="User Name"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={styles.input}
          required
        />

        <button
          type="button"
          onClick={addOrderItem}
          style={styles.plusButton}
          title="Add Pizza Item"
        >
          +
        </button>

        <div style={styles.orderItemsContainer}>
          {orderItems.map((item, index) => (
            <div key={index} style={styles.orderItemRow}>
              <input
                type="number"
                placeholder="Pizza ID"
                value={item.pizzaId}
                onChange={(e) =>
                  updateOrderItem(index, "pizzaId", e.target.value)
                }
                style={styles.pizzaInput}
                required
                min={1}
              />
              <input
                type="number"
                placeholder="Quantity"
                value={item.quantity}
                onChange={(e) =>
                  updateOrderItem(index, "quantity", e.target.value)
                }
                style={styles.quantityInput}
                required
                min={1}
              />
            </div>
          ))}
        </div>

        <input
          type="text"
          placeholder="Order Type"
          value={orderType}
          onChange={(e) => setOrderType(e.target.value)}
          style={styles.input}
          required
        />
        <input
          type="number"
          placeholder="Total Price"
          value={totalPrice}
          onChange={(e) => setTotalPrice(e.target.value)}
          style={styles.input}
          min="0"
          step="0.01"
          required
        />
        <button type="submit" style={styles.addButton}>
          Add Order
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "900px",
    margin: "40px auto",
    padding: "20px",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    color: "#333",
  },
  heading: {
    textAlign: "center",
    marginBottom: "30px",
    fontWeight: "700",
    fontSize: "2rem",
    letterSpacing: "0.05em",
  },
  topBar: {
    display: "flex",
    justifyContent: "flex-end",
    marginBottom: "8px",
  },
  pageSizeLabel: {
    fontWeight: "600",
    fontSize: "0.9rem",
    userSelect: "none",
  },
  pageSizeInput: {
    width: "60px",
    marginLeft: "8px",
    padding: "5px 8px",
    fontSize: "1rem",
    borderRadius: "6px",
    border: "1px solid #ccc",
    textAlign: "center",
  },
  table: {
    width: "100%",
    borderCollapse: "separate",
    borderSpacing: "0 8px",
    marginBottom: "25px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    backgroundColor: "#fff",
    borderRadius: "8px",
  },
  clickableHeader: {
    cursor: "pointer",
    userSelect: "none",
    padding: "12px 15px",
    backgroundColor: "#f0f0f0",
    fontWeight: "600",
    textAlign: "center",
    borderBottom: "2px solid #ddd",
    borderTopLeftRadius: "8px",
    borderTopRightRadius: "8px",
    transition: "background-color 0.3s ease",
  },
  row: {
    transition: "background-color 0.2s ease",
  },
  cell: {
    textAlign: "center",
    padding: "12px 15px",
    verticalAlign: "middle",
    borderBottom: "1px solid #eee",
  },
  pagination: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: "30px",
    gap: "15px",
  },
  button: {
    padding: "10px 18px",
    cursor: "pointer",
    borderRadius: "6px",
    border: "1px solid #ccc",
    backgroundColor: "#fafafa",
    fontWeight: "600",
    transition: "background-color 0.2s ease",
  },
  pageInfo: {
    fontSize: "16px",
    fontWeight: "600",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    maxWidth: "400px",
    margin: "auto",
  },
  plusButton: {
    alignSelf: "flex-start",
    fontSize: "24px",
    fontWeight: "bold",
    width: "36px",
    height: "36px",
    cursor: "pointer",
    borderRadius: "6px",
    border: "1px solid #007BFF",
    backgroundColor: "#007BFF",
    color: "white",
    lineHeight: "28px",
    userSelect: "none",
  },
  orderItemsContainer: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    marginBottom: "10px",
  },
  orderItemRow: {
    display: "flex",
    gap: "10px",
  },
  pizzaInput: {
    flex: 2,
    padding: "8px",
    borderRadius: "6px",
    border: "1px solid #ccc",
  },
  quantityInput: {
    flex: 1,
    padding: "8px",
    borderRadius: "6px",
    border: "1px solid #ccc",
  },
  input: {
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #ccc",
    fontSize: "1rem",
  },
  addButton: {
    padding: "10px 20px",
    borderRadius: "6px",
    border: "none",
    backgroundColor: "#007BFF",
    color: "white",
    fontWeight: "600",
    cursor: "pointer",
    transition: "background-color 0.3s ease",
  },
};
