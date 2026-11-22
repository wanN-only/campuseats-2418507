Week 6
1.Explain, step by step, what happens from the moment you click Place order until the new order appears on your Orders page. Name the functions in your own code that run, and say why you never call setOrders yourself.

1.CheckoutForm submits and calls onPlaceOrder(details), which is handlePlaceOrder in CartPage.
2.handlePlaceOrder clears the error and calls await placeOrders(user, cart, details).
3.placeOrders (services/orders.js) groups the cart lines by vendorId, creates one order per vendor with batch.set(...) (student info, items, total, status: 'Received', createdAt: serverTimestamp()), then await batch.commit() writes them to the orders collection in Firestore.
4.Back in handlePlaceOrder, because no error was thrown: clearCart() (from CartProvider) empties the cart, then navigate('/orders') changes the page.
5.OrdersPage mounts and calls useMyOrders(), whose useEffect calls subscribeToMyOrders(user.uid, ...).
6.subscribeToMyOrders runs onSnapshot on the query where('studentUid', '==', uid). Firestore sends the current matching orders (including the new one). The callback maps the docs, sorts newest first, and calls onData(orders).
7.onData is the hook's callback, which runs setOrders(data) and setLoading(false). React re-renders and  the new order appears in the list.

2.Why is orders a top-level collection, and why does each order copy vendorName and each item’s name and price instead of storing only IDs?

Why orders is a top-level collection
-One order is one document. An order belongs to a student and a vendor, so neither parent is the natural owner. The menu is different: it belongs only to its vendor, so it is a subcollection
-Simple security rules. Access can be decided on the order's own fields (studentUid, vendorId).

Why copy vendorName, name and price instead of only IDs
-An order is a historical record. If a vendor later changes a price or renames or deletes a menu item, the old order must still show what the student actually bought and paid. With only IDs, the total would no longer match the displayed prices.
-No extra reads. Firestore has no joins. With IDs only, showing one order would need extra reads for the vendor and every item. Copying the data lets the Orders page render from a single document.


3.Your personal feature: which Firestore path and fields hold its data, and which line of your code reads it? Paste that line.

Line that reads it from Firestore (subscribeToMyOrders in services/orders.js):
const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))

Line that shows it (OrdersPage.jsx):
{i.note && <em> — “{i.note}”</em>}
