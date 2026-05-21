import express from "express";
import cors from "cors";
import nodemailer from "nodemailer";
import { v4 as uuidv4 } from "uuid";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static(join(__dirname, "public")));

// ── Email Store (in-memory, replace with DB in production) ──────────────────
const emails = [];
const subscribers = [
  { id: uuidv4(), email: "test@muskfoundation.org", name: "Elon Musk", status: "active", subscribedAt: new Date().toISOString() },
  { id: uuidv4(), email: "support@elonmuskoffice.com", name: "Support Team", status: "active", subscribedAt: new Date().toISOString() },
];

// ── Nodemailer Transport ─────────────────────────────────────────────────────
// Configure with your SMTP credentials in .env or Vercel env vars
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
  },
  tls: { rejectUnauthorized: false },
});

// ── Tesla-style Email Templates ──────────────────────────────────────────────
const EMAIL_TEMPLATES = {
  newsletter_weekly: {
    id: "newsletter_weekly",
    label: "Weekly Newsletter",
    subject: "⚡ Direct from Tesla — This Week in Innovation",
    preview: "Your weekly dose of Tesla news, product updates, and behind-the-scenes moments.",
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>⚡ Tesla Weekly</title>
<style>
  body { margin: 0; padding: 0; background: #000; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  .container { max-width: 600px; margin: 0 auto; background: #141414; }
  .header { background: #000; padding: 32px 40px; text-align: center; border-bottom: 1px solid #222; }
  .logo { font-size: 28px; font-weight: 700; color: #E31937; letter-spacing: -1px; }
  .logo span { color: #fff; }
  .hero { background: linear-gradient(135deg, #1a1a1a 0%, #2d0000 100%); padding: 48px 40px; text-align: center; }
  .hero h1 { color: #fff; font-size: 32px; font-weight: 600; margin: 0 0 16px; line-height: 1.2; }
  .hero p { color: #888; font-size: 16px; margin: 0; }
  .tag { display: inline-block; background: #E31937; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 16px; }
  .content { padding: 40px; }
  .card { background: #1e1e1e; border-radius: 16px; padding: 32px; margin-bottom: 24px; border: 1px solid #2a2a2a; }
  .card h2 { color: #fff; font-size: 20px; font-weight: 600; margin: 0 0 12px; }
  .card p { color: #aaa; font-size: 15px; line-height: 1.6; margin: 0 0 16px; }
  .btn { display: inline-block; background: #E31937; color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 14px; }
  .stat-row { display: flex; gap: 16px; margin: 24px 0; }
  .stat { flex: 1; background: #1a1a1a; border-radius: 12px; padding: 20px; text-align: center; border: 1px solid #2a2a2a; }
  .stat .num { color: #E31937; font-size: 28px; font-weight: 700; }
  .stat .label { color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; margin-top: 4px; }
  .footer { background: #0a0a0a; padding: 32px 40px; text-align: center; border-top: 1px solid #1e1e1e; }
  .footer p { color: #444; font-size: 12px; margin: 0 0 8px; }
  .footer a { color: #666; text-decoration: none; }
  .unsubscribe { color: #444; font-size: 11px; text-align: center; padding: 16px; }
  @media (max-width: 480px) {
    .header, .hero, .content, .footer { padding: 24px 20px !important; }
    .hero h1 { font-size: 26px !important; }
    .stat-row { flex-direction: column; }
  }
</style>
</head>
<body>
<div class="container">
  <div class="header">
    <div class="logo">TESLA<span>⚡</span></div>
  </div>
  <div class="hero">
    <div class="tag">Weekly Digest</div>
    <h1>Direct from Tesla HQ<br>Week of {{weekDate}}</h1>
    <p>Innovation, updates, and what matters most.</p>
  </div>
  <div class="content">
    <div class="card">
      <h2>🚀 What We Built This Week</h2>
      <p>{{highlights}}</p>
    </div>
    <div class="stat-row">
      <div class="stat"><div class="num">{{stat1}}</div><div class="label">{{stat1Label}}</div></div>
      <div class="stat"><div class="num">{{stat2}}</div><div class="label">{{stat2Label}}</div></div>
      <div class="stat"><div class="num">{{stat3}}</div><div class="label">{{stat3Label}}</div></div>
    </div>
    <div class="card">
      <h2>⚡ Product Update</h2>
      <p>{{productUpdate}}</p>
      <a href="https://tesla.com" class="btn">Learn More</a>
    </div>
  </div>
  <div class="footer">
    <p>Tesla, Inc. — 3500 Deer Creek Road, Palo Alto, CA 94304</p>
    <p><a href="#">Privacy Policy</a> &nbsp;·&nbsp; <a href="#">Terms of Service</a> &nbsp;·&nbsp; <a href="#">Contact</a></p>
  </div>
  <div class="unsubscribe">
    <a href="#">Unsubscribe</a> from this list
  </div>
</div>
</body>
</html>`,
  },

  product_announcement: {
    id: "product_announcement",
    label: "Product Announcement",
    subject: "🆕 Tesla {{productName}} — Now Available",
    preview: "Introducing the all-new Tesla product you've been waiting for.",
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{productName}}</title>
<style>
  body { margin: 0; padding: 0; background: #000; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
  .container { max-width: 600px; margin: 0 auto; background: #141414; }
  .header { background: #000; padding: 32px 40px; text-align: center; }
  .logo { font-size: 28px; font-weight: 700; color: #E31937; }
  .hero-img { width: 100%; height: 300px; object-fit: cover; background: linear-gradient(135deg, #1a1a1a, #2d0000); display: flex; align-items: center; justify-content: center; }
  .hero-img span { color: #444; font-size: 48px; }
  .content { padding: 40px; }
  .title { color: #fff; font-size: 36px; font-weight: 700; margin: 0 0 16px; }
  .subtitle { color: #888; font-size: 18px; margin: 0 0 32px; }
  .price { display: inline-block; background: #E31937; color: #fff; font-size: 24px; font-weight: 700; padding: 8px 24px; border-radius: 8px; }
  .features { list-style: none; padding: 0; margin: 24px 0; }
  .features li { color: #ccc; font-size: 15px; padding: 12px 0; border-bottom: 1px solid #222; }
  .features li::before { content: "⚡"; margin-right: 12px; }
  .btn { display: inline-block; background: #fff; color: #000; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-weight: 700; font-size: 16px; margin-right: 12px; }
  .btn-secondary { background: transparent; border: 2px solid #333; color: #888; }
  .footer { background: #0a0a0a; padding: 32px 40px; text-align: center; }
  @media (max-width: 480px) { .content { padding: 24px 20px !important; } .title { font-size: 28px !important; } }
</style>
</head>
<body>
<div class="container">
  <div class="header"><div class="logo">TESLA⚡</div></div>
  <div class="hero-img"><span>⚡</span></div>
  <div class="content">
    <h1 class="title">{{productName}}</h1>
    <p class="subtitle">{{tagline}}</p>
    <span class="price">{{price}}</span>
    <ul class="features">
      {{#each features}}
      <li>{{this}}</li>
      {{/each}}
    </ul>
    <a href="#" class="btn">Order Now</a>
    <a href="#" class="btn btn-secondary">Learn More</a>
  </div>
  <div class="footer"><p style="color:#444;font-size:12px;">Tesla, Inc. · 3500 Deer Creek Road, Palo Alto, CA 94304</p></div>
</div>
</body>
</html>`,
  },

  order_confirmation: {
    id: "order_confirmation",
    label: "Order Confirmation",
    subject: "✅ Your Tesla Order is Confirmed — {{orderId}}",
    preview: "Your Tesla order has been confirmed. Details inside.",
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Order Confirmed</title>
<style>
  body { margin: 0; padding: 0; background: #000; font-family: -apple-system, sans-serif; }
  .container { max-width: 600px; margin: 0 auto; background: #141414; }
  .header { background: #000; padding: 32px 40px; text-align: center; border-bottom: 1px solid #222; }
  .logo { font-size: 28px; font-weight: 700; color: #E31937; }
  .content { padding: 40px; }
  .success-icon { width: 80px; height: 80px; background: #E31937; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
  .success-icon span { color: #fff; font-size: 36px; }
  h1 { color: #fff; font-size: 28px; text-align: center; margin: 0 0 8px; }
  .subtitle { color: #888; text-align: center; font-size: 15px; margin: 0 0 32px; }
  .order-box { background: #1e1e1e; border-radius: 16px; padding: 32px; border: 1px solid #2a2a2a; margin-bottom: 24px; }
  .order-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #2a2a2a; }
  .order-row:last-child { border: none; }
  .order-label { color: #666; font-size: 14px; }
  .order-value { color: #fff; font-size: 14px; font-weight: 600; }
  .total { font-size: 20px; color: #E31937; font-weight: 700; }
  .btn { display: block; background: #E31937; color: #fff; text-decoration: none; padding: 16px; border-radius: 8px; text-align: center; font-weight: 700; font-size: 15px; margin-top: 24px; }
  .footer { background: #0a0a0a; padding: 24px 40px; text-align: center; }
  @media (max-width: 480px) { .content { padding: 24px 20px !important; } }
</style>
</head>
<body>
<div class="container">
  <div class="header"><div class="logo">TESLA⚡</div></div>
  <div class="content">
    <div class="success-icon"><span>✓</span></div>
    <h1>Order Confirmed</h1>
    <p class="subtitle">Thank you for choosing Tesla, {{customerName}}.</p>
    <div class="order-box">
      <div class="order-row"><span class="order-label">Order ID</span><span class="order-value">{{orderId}}</span></div>
      <div class="order-row"><span class="order-label">Model</span><span class="order-value">{{model}}</span></div>
      <div class="order-row"><span class="order-label">Estimated Delivery</span><span class="order-value">{{deliveryDate}}</span></div>
      <div class="order-row"><span class="order-label">Payment Method</span><span class="order-value">{{paymentMethod}}</span></div>
      <div class="order-row"><span class="order-label">Total</span><span class="order-value total">{{total}}</span></div>
    </div>
    <a href="#" class="btn">View Order Status</a>
  </div>
  <div class="footer"><p style="color:#444;font-size:12px;">Questions? Contact us at support@tesla.com</p></div>
</div>
</body>
</html>`,
  },

  service_update: {
    id: "service_update",
    label: "Service Update",
    subject: "🔧 Your Tesla Service Appointment — {{date}}",
    preview: "Your service appointment has been scheduled.",
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Service Appointment</title>
<style>
  body { margin: 0; padding: 0; background: #000; font-family: -apple-system, sans-serif; }
  .container { max-width: 600px; margin: 0 auto; background: #141414; }
  .header { background: #000; padding: 32px 40px; text-align: center; }
  .logo { font-size: 28px; font-weight: 700; color: #E31937; }
  .content { padding: 40px; }
  h1 { color: #fff; font-size: 26px; margin: 0 0 24px; }
  .detail-card { background: #1e1e1e; border-radius: 16px; padding: 28px; margin-bottom: 24px; border: 1px solid #2a2a2a; }
  .detail-row { display: flex; gap: 16px; margin-bottom: 16px; }
  .detail-icon { width: 44px; height: 44px; background: #E31937; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 18px; flex-shrink: 0; }
  .detail-text h3 { color: #fff; font-size: 15px; margin: 0 0 4px; }
  .detail-text p { color: #888; font-size: 13px; margin: 0; }
  .btn { display: block; background: #E31937; color: #fff; text-decoration: none; padding: 16px; border-radius: 8px; text-align: center; font-weight: 700; }
  .footer { background: #0a0a0a; padding: 24px 40px; text-align: center; }
  @media (max-width: 480px) { .content { padding: 24px 20px !important; } }
</style>
</head>
<body>
<div class="container">
  <div class="header"><div class="logo">TESLA⚡</div></div>
  <div class="content">
    <h1>Your Service Appointment</h1>
    <div class="detail-card">
      <div class="detail-row">
        <div class="detail-icon">📅</div>
        <div class="detail-text"><h3>{{date}}</h3><p>Date & Time</p></div>
      </div>
      <div class="detail-row">
        <div class="detail-icon">📍</div>
        <div class="detail-text"><h3>{{location}}</h3><p>Service Center</p></div>
      </div>
      <div class="detail-row">
        <div class="detail-icon">🔧</div>
        <div class="detail-text"><h3>{{serviceType}}</h3><p>Service Type</p></div>
      </div>
    </div>
    <a href="#" class="btn">Reschedule or Cancel</a>
  </div>
  <div class="footer"><p style="color:#444;font-size:12px;">Tesla, Inc. · 3500 Deer Creek Road, Palo Alto, CA 94304</p></div>
</div>
</body>
</html>`,
  },

  referral_reward: {
    id: "referral_reward",
    label: "Referral Reward",
    subject: "🎁 You've Earned a Tesla Referral Reward — ${{amount}}",
    preview: "Your referral bonus is ready to claim.",
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Referral Reward</title>
<style>
  body { margin: 0; padding: 0; background: #000; font-family: -apple-system, sans-serif; }
  .container { max-width: 600px; margin: 0 auto; background: #141414; }
  .header { background: #000; padding: 32px 40px; text-align: center; }
  .logo { font-size: 28px; font-weight: 700; color: #E31937; }
  .hero { background: linear-gradient(135deg, #1a0000, #2d0000); padding: 48px 40px; text-align: center; }
  .amount { font-size: 72px; font-weight: 700; color: #E31937; margin: 0; }
  .subtitle { color: #888; font-size: 16px; margin: 8px 0 0; }
  .content { padding: 40px; }
  .card { background: #1e1e1e; border-radius: 16px; padding: 28px; border: 1px solid #2a2a2a; margin-bottom: 24px; }
  .card h2 { color: #fff; font-size: 18px; margin: 0 0 8px; }
  .card p { color: #888; font-size: 14px; margin: 0; }
  .btn { display: block; background: #E31937; color: #fff; text-decoration: none; padding: 16px; border-radius: 8px; text-align: center; font-weight: 700; }
  .footer { background: #0a0a0a; padding: 24px 40px; text-align: center; }
  @media (max-width: 480px) { .hero, .content { padding: 32px 20px !important; } .amount { font-size: 56px !important; } }
</style>
</head>
<body>
<div class="container">
  <div class="header"><div class="logo">TESLA⚡</div></div>
  <div class="hero">
    <p class="amount">${{amount}}</p>
    <p class="subtitle">Your referral reward is here!</p>
  </div>
  <div class="content">
    <div class="card">
      <h2>Claim Your Reward</h2>
      <p>Your friend {{friendName}} took delivery of their Tesla. As a thank you, here's ${{amount}} to use toward your next Tesla purchase, service, or merchandise.</p>
    </div>
    <div class="card">
      <h2>Share & Earn More</h2>
      <p>Share your referral link and earn $500 for each friend who takes delivery.</p>
    </div>
    <a href="#" class="btn">Claim ${{amount}} Now</a>
  </div>
  <div class="footer"><p style="color:#444;font-size:12px;">Tesla, Inc. · 3500 Deer Creek Road, Palo Alto, CA 94304</p></div>
</div>
</body>
</html>`,
  },
};

// ── Auto-Send Newsletter Scheduler ────────────────────────────────────────────
let newsletterScheduler = null;
const SCHEDULED_NEWSLETTERS = [
  {
    id: uuidv4(),
    templateId: "newsletter_weekly",
    subject: "⚡ Tesla Weekly Digest — The Future is Electric",
    scheduledFor: new Date(Date.now() + 60_000).toISOString(), // 1 minute from now
    status: "scheduled",
    data: {
      weekDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      highlights: "FSD v13 is now live across North America. 10,000+ Superchargers now open globally. Cybertruck production ramped to 1,000 units/week.",
      stat1: "2.1M", stat1Label: "Miles Driven",
      stat2: "847", stat2Label: "Superchargers",
      stat3: "99.7%", stat3Label: "Uptime",
      productUpdate: "Tesla Powerwall 3 is now available — 3x storage capacity with seamless whole-home backup.",
    },
  },
  {
    id: uuidv4(),
    templateId: "product_announcement",
    subject: "🆕 Tesla Roadster 2.0 — 0-60 in 1.1 Seconds",
    scheduledFor: new Date(Date.now() + 120_000).toISOString(), // 2 minutes from now
    status: "scheduled",
    data: {
      productName: "Tesla Roadster",
      tagline: "The fastest production car ever made.",
      price: "$200,000",
      features: ["0-60 mph in 1.1 seconds", "620-mile range", "Top speed: 250+ mph", "SpaceX thruster package"],
    },
  },
  {
    id: uuidv4(),
    templateId: "referral_reward",
    subject: "🎁 $500 Tesla Referral Bonus — Limited Time",
    scheduledFor: new Date(Date.now() + 180_000).toISOString(), // 3 minutes from now
    status: "scheduled",
    data: {
      amount: "500",
      friendName: "Alex Johnson",
    },
  },
  {
    id: uuidv4(),
    templateId: "newsletter_weekly",
    subject: "⚡ Tesla Q2 Update — Record Deliveries",
    scheduledFor: new Date(Date.now() + 240_000).toISOString(), // 4 minutes from now
    status: "scheduled",
    data: {
      weekDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      highlights: "Q2 saw record-breaking deliveries with 500,000+ vehicles delivered. Robotaxi fleet growing in SF and Austin. Optimus robot entering beta production.",
      stat1: "500K+", stat1Label: "Deliveries",
      stat2: "$25B", stat2Label: "Revenue",
      stat3: "18%", stat3Label: "Growth",
      productUpdate: "Tesla Insurance now available in 15 states — real-time pricing based on driving behavior.",
    },
  },
  {
    id: uuidv4(),
    templateId: "service_update",
    subject: "🔧 Tesla Service Reminder —预约确认",
    scheduledFor: new Date(Date.now() + 300_000).toISOString(), // 5 minutes from now
    status: "scheduled",
    data: {
      date: new Date(Date.now() + 86400000 * 3).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }),
      location: "Tesla Service Center, Palo Alto",
      serviceType: "Annual Inspection & Tire Rotation",
    },
  },
  {
    id: uuidv4(),
    templateId: "order_confirmation",
    subject: "✅ Order Confirmed — Tesla Model S Plaid",
    scheduledFor: new Date(Date.now() + 360_000).toISOString(), // 6 minutes from now
    status: "scheduled",
    data: {
      customerName: "Valued Customer",
      orderId: "TS-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
      model: "Model S Plaid",
      deliveryDate: new Date(Date.now() + 86400000 * 30).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      paymentMethod: "Financing",
      total: "$124,990",
    },
  },
  {
    id: uuidv4(),
    templateId: "product_announcement",
    subject: "🆕 Tesla Optimus Robot — Now Taking Reservations",
    scheduledFor: new Date(Date.now() + 420_000).toISOString(), // 7 minutes from now
    status: "scheduled",
    data: {
      productName: "Optimus Robot",
      tagline: "The future of humanoid robotics, from Tesla.",
      price: "$30,000",
      features: ["Autonomous navigation", "Human-like dexterity", "20-hour battery life", "Learns from human demonstration"],
    },
  },
  {
    id: uuidv4(),
    templateId: "newsletter_weekly",
    subject: "⚡ Tesla Energy — Powering the Planet",
    scheduledFor: new Date(Date.now() + 480_000).toISOString(), // 8 minutes from now
    status: "scheduled",
    data: {
      weekDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      highlights: "Megapack deployments up 300% YoY. Texas grid now powered 40% by Tesla Energy. Solar roof installations hitting record numbers.",
      stat1: "10GWh", stat1Label: "Storage Deployed",
      stat2: "50K+", stat2Label: "Homes Powered",
      stat3: "40%", stat3Label: "TX Grid Share",
      productUpdate: "Tesla Powerwall 3 now supports vehicle-to-home backup for Model S, X, 3, Y, Cybertruck.",
    },
  },
  {
    id: uuidv4(),
    templateId: "referral_reward",
    subject: "🎁 Tesla Referral — Your $500 Reward Expires in 7 Days",
    scheduledFor: new Date(Date.now() + 540_000).toISOString(), // 9 minutes from now
    status: "scheduled",
    data: {
      amount: "500",
      friendName: "Jordan Lee",
    },
  },
  {
    id: uuidv4(),
    templateId: "newsletter_weekly",
    subject: "⚡ FSD v13 — The Most Advanced Self-Driving Yet",
    scheduledFor: new Date(Date.now() + 600_000).toISOString(), // 10 minutes from now
    status: "scheduled",
    data: {
      weekDate: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      highlights: "FSD v13 now handles 10x more complex scenarios. Emergency vehicle detection improved 40%. Navigate on Autopilot expanded to 50 new cities.",
      stat1: "250M", stat1Label: "Miles Supervised",
      stat2: "99.1%", stat2Label: "Safety Score",
      stat3: "50", stat3Label: "New Cities",
      productUpdate: "FSD v13 subscription now $99/month — no upfront commitment required.",
    },
  },
];

// Auto-send scheduler: fires each queued newsletter at its scheduled time
function startNewsletterScheduler() {
  if (newsletterScheduler) clearInterval(newsletterScheduler);
  console.log("[SCHEDULER] Newsletter auto-send started — " + SCHEDULED_NEWSLETTERS.length + " emails queued");

  newsletterScheduler = setInterval(() => {
    const now = new Date();
    SCHEDULED_NEWSLETTERS.forEach((newsletter) => {
      if (newsletter.status === "scheduled" && new Date(newsletter.scheduledFor) <= now) {
        const template = EMAIL_TEMPLATES[newsletter.templateId];
        if (!template) return;

        const renderedHtml = renderTemplate(template.html, newsletter.data);
        subscribers.forEach((sub) => {
          const emailRecord = {
            id: uuidv4(),
            to: sub.email,
            subject: newsletter.subject,
            html: renderedHtml,
            templateId: newsletter.templateId,
            status: "queued",
            scheduledAt: newsletter.scheduledFor,
            sentAt: now.toISOString(),
            scheduledFrom: newsletter.id,
          };
          emails.push(emailRecord);

          // Attempt actual send if SMTP configured
          if (process.env.SMTP_USER && process.env.SMTP_PASS) {
            transporter.sendMail({
              from: `"Tesla" <${process.env.SMTP_USER}>`,
              to: sub.email,
              subject: newsletter.subject,
              html: renderedHtml,
            }).then(() => {
              emailRecord.status = "sent";
              console.log(`[SENT] ${newsletter.subject} → ${sub.email}`);
            }).catch((err) => {
              emailRecord.status = "failed";
              emailRecord.error = err.message;
              console.log(`[FAILED] ${newsletter.subject} → ${sub.email}: ${err.message}`);
            });
          } else {
            console.log(`[QUEUED] ${newsletter.subject} → ${sub.email} (no SMTP — demo mode)`);
          }
        });

        newsletter.status = "sent";
      }
    });
  }, 30_000); // Check every 30 seconds
}

startNewsletterScheduler();

// ── Template Rendering (simple mustache-like) ────────────────────────────────
function renderTemplate(html, data) {
  let result = html;
  for (const [key, val] of Object.entries(data)) {
    result = result.replace(new RegExp(`{{${key}}}`, "g"), val);
  }
  // Handle {{#each}} blocks (basic)
  result = result.replace(/\{\{#each\}\}([\s\S]*?)\{\{\/each\}\}/g, (match, content) => {
    return Array.isArray(data.features) ? data.features.map(f => content.replace(/\{\{this\}\}/g, f)).join("") : "";
  });
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Tesla Email API", timestamp: new Date().toISOString(), emailsQueued: emails.length, subscribers: subscribers.length });
});

// Get all templates
app.get("/api/templates", (req, res) => {
  res.json({
    success: true,
    data: Object.entries(EMAIL_TEMPLATES).map(([id, t]) => ({ id, label: t.label, subject: t.subject, preview: t.preview })),
  });
});

// Get single template
app.get("/api/templates/:id", (req, res) => {
  const t = EMAIL_TEMPLATES[req.params.id];
  if (!t) return res.status(404).json({ success: false, error: "Template not found" });
  res.json({ success: true, data: t });
});

// Preview template with sample data
app.get("/api/templates/:id/preview", (req, res) => {
  const t = EMAIL_TEMPLATES[req.params.id];
  if (!t) return res.status(404).json({ success: false, error: "Template not found" });
  res.json({ success: true, html: renderTemplate(t.html, getSampleData(req.params.id)) });
});

// Get all emails
app.get("/api/emails", (req, res) => {
  const page = parseInt(req.query.page || "1");
  const limit = parseInt(req.query.limit || "20");
  const filtered = emails.filter((e) => {
    if (req.query.status && e.status !== req.query.status) return false;
    if (req.query.to && !e.to.includes(req.query.to)) return false;
    return true;
  });
  const paginated = filtered.slice((page - 1) * limit, page * limit);
  res.json({ success: true, data: paginated, total: filtered.length, page, limit });
});

// Get email by ID
app.get("/api/emails/:id", (req, res) => {
  const email = emails.find((e) => e.id === req.params.id);
  if (!email) return res.status(404).json({ success: false, error: "Email not found" });
  res.json({ success: true, data: email });
});

// Send email (single)
app.post("/api/emails/send", async (req, res) => {
  const { to, subject, templateId, data, html } = req.body;
  if (!to || !subject) return res.status(400).json({ success: false, error: "to and subject are required" });

  let emailHtml = html;
  if (templateId) {
    const t = EMAIL_TEMPLATES[templateId];
    if (!t) return res.status(404).json({ success: false, error: "Template not found" });
    emailHtml = renderTemplate(t.html, data || getSampleData(templateId));
  }
  if (!emailHtml) return res.status(400).json({ success: false, error: "html or templateId required" });

  const record = { id: uuidv4(), to, subject, html: emailHtml, templateId, status: "queued", createdAt: new Date().toISOString() };
  emails.push(record);

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      await transporter.sendMail({ from: `"Tesla" <${process.env.SMTP_USER}>`, to, subject, html: emailHtml });
      record.status = "sent";
      record.sentAt = new Date().toISOString();
    } catch (err) {
      record.status = "failed";
      record.error = err.message;
    }
  } else {
    console.log(`[SEND] ${subject} → ${to} (no SMTP configured)`);
  }

  res.json({ success: true, data: record });
});

// Batch send — send to multiple recipients
app.post("/api/emails/batch", async (req, res) => {
  const { recipients, subject, templateId, data, html } = req.body;
  if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
    return res.status(400).json({ success: false, error: "recipients array required" });
  }

  let emailHtml = html;
  if (templateId) {
    const t = EMAIL_TEMPLATES[templateId];
    if (!t) return res.status(404).json({ success: false, error: "Template not found" });
    emailHtml = renderTemplate(t.html, data || getSampleData(templateId));
  }
  if (!emailHtml) return res.status(400).json({ success: false, error: "html or templateId required" });

  const results = [];
  for (const recipient of recipients) {
    const email = typeof recipient === "string" ? recipient : recipient.email;
    const name = typeof recipient === "object" ? recipient.name : null;
    const personalizedHtml = name ? emailHtml.replace(/\{\{name\}\}/g, name) : emailHtml;

    const record = { id: uuidv4(), to: email, subject, html: personalizedHtml, templateId, status: "queued", createdAt: new Date().toISOString() };
    emails.push(record);

    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        await transporter.sendMail({ from: `"Tesla" <${process.env.SMTP_USER}>`, to: email, subject, html: personalizedHtml });
        record.status = "sent";
        record.sentAt = new Date().toISOString();
      } catch (err) {
        record.status = "failed";
        record.error = err.message;
      }
    }

    results.push({ email, status: record.status });
  }

  res.json({ success: true, data: { sent: results.length, results } });
});

// Get subscribers
app.get("/api/subscribers", (req, res) => {
  res.json({ success: true, data: subscribers, total: subscribers.length });
});

// Add subscriber
app.post("/api/subscribers", (req, res) => {
  const { email, name } = req.body;
  if (!email) return res.status(400).json({ success: false, error: "email required" });
  const existing = subscribers.find((s) => s.email === email);
  if (existing) return res.status(409).json({ success: false, error: "Subscriber already exists", data: existing });

  const sub = { id: uuidv4(), email, name: name || "", status: "active", subscribedAt: new Date().toISOString() };
  subscribers.push(sub);
  res.json({ success: true, data: sub });
});

// Remove subscriber
app.delete("/api/subscribers/:email", (req, res) => {
  const idx = subscribers.findIndex((s) => s.email === req.params.email);
  if (idx === -1) return res.status(404).json({ success: false, error: "Subscriber not found" });
  subscribers.splice(idx, 1);
  res.json({ success: true, message: "Unsubscribed" });
});

// Get scheduled newsletters
app.get("/api/scheduled", (req, res) => {
  res.json({ success: true, data: SCHEDULED_NEWSLETTERS });
});

// Schedule a new newsletter
app.post("/api/scheduled", (req, res) => {
  const { templateId, subject, data, scheduledFor } = req.body;
  if (!templateId || !subject || !scheduledFor) return res.status(400).json({ success: false, error: "templateId, subject, scheduledFor required" });

  const newsletter = { id: uuidv4(), templateId, subject, data: data || {}, scheduledFor, status: "scheduled" };
  SCHEDULED_NEWSLETTERS.push(newsletter);
  res.json({ success: true, data: newsletter });
});

// Update scheduled newsletter
app.put("/api/scheduled/:id", (req, res) => {
  const nl = SCHEDULED_NEWSLETTERS.find((n) => n.id === req.params.id);
  if (!nl) return res.status(404).json({ success: false, error: "Scheduled newsletter not found" });
  Object.assign(nl, req.body);
  res.json({ success: true, data: nl });
});

// Delete scheduled newsletter
app.delete("/api/scheduled/:id", (req, res) => {
  const idx = SCHEDULED_NEWSLETTERS.findIndex((n) => n.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, error: "Scheduled newsletter not found" });
  SCHEDULED_NEWSLETTERS.splice(idx, 1);
  res.json({ success: true, message: "Deleted" });
});

// Stats endpoint
app.get("/api/stats", (req, res) => {
  const sent = emails.filter((e) => e.status === "sent").length;
  const failed = emails.filter((e) => e.status === "failed").length;
  const queued = emails.filter((e) => e.status === "queued").length;
  res.json({
    success: true,
    data: {
      total: emails.length,
      sent,
      failed,
      queued,
      subscribers: subscribers.length,
      scheduled: SCHEDULED_NEWSLETTERS.filter((n) => n.status === "scheduled").length,
    },
  });
});

// Email stats per template
app.get("/api/templates/:id/stats", (req, res) => {
  const templateEmails = emails.filter((e) => e.templateId === req.params.id);
  res.json({
    success: true,
    data: {
      total: templateEmails.length,
      sent: templateEmails.filter((e) => e.status === "sent").length,
      failed: templateEmails.filter((e) => e.status === "failed").length,
      queued: templateEmails.filter((e) => e.status === "queued").length,
    },
  });
});

// Serve demo dashboard
app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Tesla Email API — Dashboard</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #000; color: #fff; font-family: -apple-system, sans-serif; min-height: 100vh; }
  .nav { background: #0a0a0a; padding: 20px 40px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #1e1e1e; }
  .logo { font-size: 24px; font-weight: 800; color: #E31937; }
  .logo span { color: #fff; }
  .content { max-width: 1200px; margin: 0 auto; padding: 40px; }
  h1 { font-size: 32px; font-weight: 700; margin-bottom: 8px; }
  .subtitle { color: #666; margin-bottom: 40px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 40px; }
  .stat-card { background: #141414; border-radius: 16px; padding: 28px; border: 1px solid #222; }
  .stat-card .num { font-size: 40px; font-weight: 700; color: #E31937; }
  .stat-card .label { color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin-top: 8px; }
  h2 { font-size: 20px; font-weight: 600; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; }
  th { color: #666; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; text-align: left; padding: 12px 16px; border-bottom: 1px solid #222; }
  td { color: #ccc; font-size: 14px; padding: 16px; border-bottom: 1px solid #1a1a1a; }
  tr:hover { background: #1a1a1a; }
  .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
  .status-sent { background: #0a2f1a; color: #00c853; }
  .status-queued { background: #2a1a00; color: #ffab00; }
  .status-failed { background: #2a0a0a; color: #ff1744; }
  .status-scheduled { background: #0a1a2f; color: #448aff; }
  .section { background: #141414; border-radius: 16px; padding: 32px; border: 1px solid #222; margin-bottom: 24px; }
  .api-row { display: flex; gap: 12px; align-items: center; padding: 12px 0; border-bottom: 1px solid #1e1e1e; }
  .method { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 4px; min-width: 60px; text-align: center; }
  .method-get { background: #0a2f1a; color: #00c853; }
  .method-post { background: #0a1a2f; color: #448aff; }
  .method-put { background: #2a1a00; color: #ffab00; }
  .method-delete { background: #2a0a0a; color: #ff1744; }
  .endpoint { color: #ccc; font-size: 13px; font-family: monospace; }
  .endpoint-desc { color: #666; font-size: 12px; margin-left: auto; }
</style>
</head>
<body>
<nav class="nav">
  <div class="logo">TESLA<span>⚡</span> Email API</div>
  <div style="color:#666;font-size:13px;">Powered by Tesla Email Platform</div>
</nav>
<div class="content">
  <h1>Tesla Email API Dashboard</h1>
  <p class="subtitle">Full-featured Tesla-style email system with auto-send newsletter scheduler</p>

  <div class="grid">
    <div class="stat-card"><div class="num" id="stat-sent">0</div><div class="label">Emails Sent</div></div>
    <div class="stat-card"><div class="num" id="stat-queued">0</div><div class="label">Queued</div></div>
    <div class="stat-card"><div class="num" id="stat-failed">0</div><div class="label">Failed</div></div>
    <div class="stat-card"><div class="num" id="stat-subs">0</div><div class="label">Subscribers</div></div>
    <div class="stat-card"><div class="num" id="stat-sched">0</div><div class="label">Scheduled</div></div>
    <div class="stat-card"><div class="num" id="stat-tmpl">${Object.keys(EMAIL_TEMPLATES).length}</div><div class="label">Templates</div></div>
  </div>

  <div class="section">
    <h2>📅 Scheduled Newsletters</h2>
    <table>
      <thead><tr><th>Subject</th><th>Template</th><th>Scheduled For</th><th>Status</th></tr></thead>
      <tbody id="sched-table"></tbody>
    </table>
  </div>

  <div class="section">
    <h2>🧠 API Endpoints</h2>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/health</span><span class="endpoint-desc">Health check</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/templates</span><span class="endpoint-desc">List all 5 templates</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/templates/:id</span><span class="endpoint-desc">Get template by ID</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/templates/:id/preview</span><span class="endpoint-desc">Preview template HTML</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/templates/:id/stats</span><span class="endpoint-desc">Template send stats</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/emails</span><span class="endpoint-desc">List all sent/queued emails</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/emails/:id</span><span class="endpoint-desc">Get email by ID</span></div>
    <div class="api-row"><span class="method method-post">POST</span><span class="endpoint">/api/emails/send</span><span class="endpoint-desc">Send single email</span></div>
    <div class="api-row"><span class="method method-post">POST</span><span class="endpoint">/api/emails/batch</span><span class="endpoint-desc">Batch send to multiple</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/subscribers</span><span class="endpoint-desc">List subscribers</span></div>
    <div class="api-row"><span class="method method-post">POST</span><span class="endpoint">/api/subscribers</span><span class="endpoint-desc">Add subscriber</span></div>
    <div class="api-row"><span class="method method-delete">DEL</span><span class="endpoint">/api/subscribers/:email</span><span class="endpoint-desc">Unsubscribe</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/scheduled</span><span class="endpoint-desc">List scheduled newsletters</span></div>
    <div class="api-row"><span class="method method-post">POST</span><span class="endpoint">/api/scheduled</span><span class="endpoint-desc">Schedule new newsletter</span></div>
    <div class="api-row"><span class="method method-put">PUT</span><span class="endpoint">/api/scheduled/:id</span><span class="endpoint-desc">Update scheduled email</span></div>
    <div class="api-row"><span class="method method-delete">DEL</span><span class="endpoint">/api/scheduled/:id</span><span class="endpoint-desc">Cancel scheduled email</span></div>
    <div class="api-row"><span class="method method-get">GET</span><span class="endpoint">/api/stats</span><span class="endpoint-desc">Overall email stats</span></div>
  </div>
</div>
<script>
async function load() {
  const stats = await fetch('/api/stats').then(r => r.json());
  document.getElementById('stat-sent').textContent = stats.data.sent;
  document.getElementById('stat-queued').textContent = stats.data.queued;
  document.getElementById('stat-failed').textContent = stats.data.failed;
  document.getElementById('stat-subs').textContent = stats.data.subscribers;
  document.getElementById('stat-sched').textContent = stats.data.scheduled;

  const sched = await fetch('/api/scheduled').then(r => r.json());
  document.getElementById('sched-table').innerHTML = sched.data.map(n => \`<tr>
    <td>\${n.subject}</td><td>\${n.templateId}</td>
    <td>\${new Date(n.scheduledFor).toLocaleString()}</td>
    <td><span class="status status-\${n.status}">\${n.status}</span></td>
  </tr>\`).join('');
}
load();
setInterval(load, 10000);
</script>
</body>
</html>`);
});

// ── Sample data per template ──────────────────────────────────────────────────
function getSampleData(templateId) {
  const samples = {
    newsletter_weekly: { weekDate: "May 21, 2026", highlights: "FSD v13 is now live. Supercharger network expanding globally.", stat1: "2.1M", stat1Label: "Miles Driven", stat2: "847", stat2Label: "Superchargers", stat3: "99.7%", stat3Label: "Uptime", productUpdate: "Powerwall 3 — 3x storage capacity." },
    product_announcement: { productName: "Tesla Model Y", tagline: "The best SUV ever made.", price: "$44,990", features: ["400mi range", "0-60 in 3.5s", "Autopilot included", "7-seat option"] },
    order_confirmation: { customerName: "Tesla Owner", orderId: "TS-ABC12345", model: "Model 3 Long Range", deliveryDate: "June 15, 2026", paymentMethod: "Cash", total: "$47,490" },
    service_update: { date: "May 25, 2026 at 10:00 AM", location: "Tesla Service, Palo Alto", serviceType: "Annual Inspection" },
    referral_reward: { amount: "500", friendName: "Your Friend" },
  };
  return samples[templateId] || {};
}

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || "3000");
app.listen(PORT, "0.0.0.0", () => {
  console.log(`\n⚡ Tesla Email API running on port ${PORT}`);
  console.log(`   Dashboard: http://localhost:${PORT}/`);
  console.log(`   10 newsletters scheduled auto-send\n`);
});