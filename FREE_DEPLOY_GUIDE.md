# Free Hosting Guide (কার্ড / বিলিং ছাড়াই ফ্রি হোস্টিং)

আপনার **Daily Savings – 365 Days Challenge** অ্যাপটি Google Cloud-এর বিলিং ছাড়াই **১০০% ফ্রি** HTTPS হোস্টিংয়ে চালানোর জন্য প্রয়োজনীয় সব কনফিগারেশন ফাইল (`netlify.toml`, `vercel.json`, `firebase.json`, `public/_redirects`) তৈরি করে দেওয়া হয়েছে।

---

## অপশন ১: Netlify (সবচেয়ে সহজ, কার্ড লাগে না)
1. অ্যাপের কোড GitHub-এ পুশ করুন (অথবা `npm run build` করে `dist/` ফোল্ডার তৈরি করুন)।
2. [app.netlify.com](https://app.netlify.com) এ ফ্রি অ্যাকাউন্ট খুলুন।
3. **Add new site → Import from Git** (অথবা **Deploy manually** দিয়ে `dist/` ফোল্ডার ড্র্যাগ-অ্যান্ড-ড্রপ করুন)।
4. Build settings স্বয়ংক্রিয়ভাবে `netlify.toml` থেকে নিয়ে নেবে:
   - Build command: `npm run build`
   - Publish directory: `dist`
5. ডিপ্লয় শেষে একটি ফ্রি HTTPS লিংক পাবেন: `https://YOUR_SITE.netlify.app`

---

## অপশন ২: Vercel (ফ্রি, কার্ড লাগে না)
1. [vercel.com](https://vercel.com) এ GitHub দিয়ে ফ্রি লগইন করুন।
2. **Add New → Project** থেকে আপনার রিপোজিটরি সিলেক্ট করুন।
3. `vercel.json` স্বয়ংক্রিয়ভাবে সেটিংস ধরে নেবে — সরাসরি **Deploy** ক্লিক করুন।
4. ফ্রি HTTPS লিংক পাবেন: `https://YOUR_SITE.vercel.app`

---

## অপশন ৩: Firebase Hosting (Spark Free Plan — কার্ড লাগে না)
আপনার প্রজেক্টে আগে থেকেই Firebase (`ifter-project`) যুক্ত আছে, তাই সরাসরি Hosting চালু করতে পারেন (এতে বিলিং লাগে না):
```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy --only hosting --project ifter-project
```
লিংক হবে: `https://ifter-project.web.app`

---

## গুরুত্বপূর্ণ: Google Sign-In চালু রাখা (অবশ্যই করবেন!)
ফ্রি হোস্টিং থেকে যে নতুন ডোমেইন/লিংকটি পাবেন, সেটিতে Google Sign-In ও Google Drive কাজ করানোর জন্য নিচের ২ জায়গায় ডোমেইনটি যোগ করুন:

1. **Firebase Console → Authentication → Settings → Authorized domains → Add domain**
   - যোগ করুন: `YOUR_SITE.netlify.app` (বা `vercel.app` / `web.app` ডোমেইন)
2. **Google Cloud Console → APIs & Services → Credentials → আপনার Web OAuth Client ID → Authorized JavaScript origins**
   - যোগ করুন: `https://YOUR_SITE.netlify.app`

---

## নোট: ব্যাকগ্রাউন্ড Web Push রিমাইন্ডার
- উপরের ফ্রি স্ট্যাটিক হোস্টগুলোতে (Netlify / Vercel / Firebase Hosting) **Google Sign-In, Google Drive সিঙ্ক, ক্যালেন্ডার, রিপোর্ট, ব্যাকআপ, PWA ফোন ইনস্টলেশন এবং ইন-অ্যাপ অ্যালার্ম** সবই সম্পূর্ণ ফ্রিতে কাজ করবে।
- অ্যাপ **পুরোপুরি বন্ধ থাকা অবস্থায়** সার্ভার-ভিত্তিক শিডিউল করা Web Push নোটিফিকেশন চাইলে ভবিষ্যতে `server.ts` কে যেকোনো ফ্রি Node.js হোস্টে (যেমন Render / Railway) চালিয়ে `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, এবং `VAPID_SUBJECT` (`mailto:you@example.com`) সেট করে দিতে পারবেন।
