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

WEEK 7

2.2 One rule explained

A user profile can be read by its owner or an admin; users can create their own profile only as student and update it without changing the role, while admins can update or delete any profile. Approved vendors can be read by anyone, but unapproved ones only by their owner or an admin. A signed-in user can apply with an unapproved shop and edit it without changing its approval or owner, while admins can create, update and delete vendors. Anyone can read menus, but only the shop owner or an admin can write to them. An order can be read by the student who placed it, the shop owner or an admin. A signed-in user can create an order only for themselves, with status Received and the correct shop owner. The shop owner can update only its status, while the ordering student can change only pickupTime or delete the order while it is still Received.

2.1 table (who reads / who writes)

| Data | Who can read | Who can write |
|---   |---           |---            |
| users | Owner, admin | Owner (cannot change role), admin |
| vendors | Anyone if approved; otherwise owner, admin | Owner (cannot change approval or owner), admin |
| menu | Anyone | Shop owner, admin |
| orders | Ordering student, shop owner, admin | Student: create, change pickup time or delete while Received (changes and deletes). Shop owner: status only |

2.2

match /menu/{itemId} {
  allow read: if true;
  allow write: if isAdmin() || (signedIn() && vendorOwner(vendorId) == request.auth.uid);
}

The first line applies this rule to every item in a vendor's menu. The second line lets anyone read the menu, even without logging in. The third line controls writing, which includes creating, updating and deleting items. An admin is allowed through isAdmin(). Otherwise, the user must be signed in and their UID must match the shop's ownerUid. A signed-out visitor is stopped by signedIn(), while a student who doesn't own the shop is stopped by the ownership check.


WEEK 8

List your tests (at least 3). For each: what it checks, and what
bug it would catch.

Test | What it checks	| Bug it would catch
1. MenuItemCard: | add to cart	| Clicking the button calls onAdd with that item	The button does nothing, or passes the wrong item
2. ProtectedRoute: guest	| A signed-out user visiting /orders sees the login page	| Guests can open private pages
3. ProtectedRoute: signed-in user	A | signed-in user sees the orders page	| Logged-in users are wrongly redirected
4. Validation: valid order	| Complete, valid details give no errors	| Valid orders are blocked

Your deployment: the steps you ran, your live URL, and one
problem you hit (e.g. 404 on refresh) with its fix.

Steps I ran
Ran firebase init in C:\reactdev\campuseats, with dist as the public directory
Added "deploy": "npm run build && firebase deploy" to the scripts in package.json
Ran npm run deploy to build the app and upload it with the Firestore rules
Checked the release in Firebase console → Hosting
Live URL: https://campuseats-2418507.web.app

Problem and fix
The build succeeded, but deployment stopped with Error reading rules file firestore.rules. I made sure a readable firestore.rules file was in the project root, then ran npm run deploy again. The deployment succeeded.

One decision from Weeks 5–8 you would make differently now,
and why.

Decision: I saved the whole menu item, including its price, in the cart in localStorage.

What I would do differently: I would save only the item ID, quantity and note, then get the latest name and price from Firestore when showing the cart.

Why: A saved cart can become outdated. If a vendor changes a price or removes an item, the student could still see the old details and order with the wrong total. Loading current data is more accurate, although it needs extra database reads and loading handling.