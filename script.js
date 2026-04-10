// --- Scroll Up/Down Animations using Intersection Observer ---
const observerOptions = { root: null, rootMargin: '0px', threshold: 0.15 };
const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
        else entry.target.classList.remove('visible'); 
    });
}, observerOptions);

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll('.scroll-observe').forEach(el => observer.observe(el));
});

// --- Dynamic Razorpay Integration Logic ---
const initializeRazorpay = async (subjectName) => {
    try {
        // 1. Ask Backend to Generate a new Razorpay Order specifically for this subject
        const orderResponse = await fetch('http://localhost:3000/create-order', { 
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subject: subjectName })
        });
        
        if (!orderResponse.ok) {
            const errorDetails = await orderResponse.json().catch(() => ({}));
            if (errorDetails.error) alert('Server Error: ' + errorDetails.error + '\n\nPLEASE REPLACE Razorpay fake keys in server.js with actual keys, and try again!');
            else alert('Payment Server might not be running. Check terminal where you ran node server.js!');
            return;
        }
        
        const orderData = await orderResponse.json();

        // 3. Normal Razorpay Window
        const options = {
            "key": "rzp_test_SbhJ84xKetqmsr", 
            "amount": orderData.amount, 
            "currency": orderData.currency || "INR",
            "name": "GATE CSE Mastery",
            "description": `${subjectName} - Notes + Short Notes + Formula Sheet`,
            "image": "https://cdn-icons-png.flaticon.com/512/3242/3242120.png",
            "order_id": orderData.id, 
            "handler": async function (response) {
                // Verify Payment
                try {
                    const verifyRes = await fetch('http://localhost:3000/verify-payment', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_signature: response.razorpay_signature
                        })
                    });
                    const verified = await verifyRes.json();
                    if (verified.status === 'success') {
                        alert(`Success! You have purchased ${subjectName}.\n\nCheck the email you entered in Razorpay to download your PDF Document!`);
                    }
                } catch(e) {
                    alert('Error verifying payment.');
                }
            },
            "theme": { "color": "#ec4899" }
        };

        const rzp = new Razorpay(options);
        rzp.on('payment.failed', function (response){ alert('Payment Failed! ' + response.error.description); });
        rzp.open();

    } catch (err) {
        console.error(err);
        alert('Could not connect to payment server. Make sure you run "node server.js" in the terminal first and you have Node installed!');
    }
};

// Bind to Dynamic Buttons
document.querySelectorAll('.subject-buy-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const subjectName = e.target.getAttribute('data-subject');
        initializeRazorpay(subjectName);
    });
});
