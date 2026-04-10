# GATE CSE Notes Selling Application

I have built the entire stack for your note selling application containing a modern heavily-animated UI and the full Razorpay backend integration!

## Visual Design Highlights
* **Scroll Animations**: Uses Intersection Observer to dynamically animate elements as you scroll up and down the page (Slide up, slide left/right).
* **Vibrant & Colourful**: Used CSS radial blobs and gradient text (`background: linear-gradient()`) for a premium aesthetic look.
* **Glassmorphism**: Elegant transparent cards over animated backgrounds.

## Files Generated
- **`index.html`**: The frontend UI.
- **`styles.css`**: The CSS styling with all animations.
- **`script.js`**: Frontend logic for Scroll Effects and opening the Razorpay window.
- **`server.js`**: The Express.js Backend that talks to SQLite and handles the Razorpay API.

## How to Run This Application
Since you denied the terminal earlier, I've set it up so you can simply double-click `index.html` at any time to see the beautiful frontend immediately.

**To run the backend with the Database & Razorpay setup:**
1. Open your terminal in this `gate-notes` folder.
2. Ensure you have Node.js installed.
3. Run `npm init -y` 
4. Run `npm install express razorpay sqlite3 cors`
5. Replace `'rzp_test_YourTestKeyHere'` in both `server.js` and `script.js` with your real Razorpay Test keys.
6. Run `node server.js`. Your full app will be locally available and capable of storing transactions in a generated SQLite Database file!
