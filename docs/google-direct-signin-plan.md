# แผนการเปลี่ยนระบบล็อกอิน Google เป็น Direct Sign-In (`signInWithIdToken`)

> เป้าหมาย: กำจัดหน้าล็อกอินที่แสดงลิงก์ `znrsjbevmrsvvrgvfbrl.supabase.co` ให้เปลี่ยนมาแสดงโดเมน/ชื่อเกม **`ลิขิตฟ้า`** โดยตรง **ฟรี 100%** (ไม่ต้องซื้อ Custom Domain ของ Supabase) พร้อมคงระบบเดิมไว้เป็น Fallback อัตโนมัติ

---

## 1. สาเหตุของปัญหาเดิม

- ปัจจุบันฟังก์ชัน `signInWithGoogle()` ใน `src/utils/cloudService.ts` เรียก `supabase.auth.signInWithOAuth({ provider: 'google' })`
- Flow นี้บังคับ redirect ผ่าน `https://znrsjbevmrsvvrgvfbrl.supabase.co/auth/v1/callback`
- เมื่อแอปใน Google Cloud ยังไม่ผ่านการ Verify กับโดเมนที่เป็นเจ้าของเอง (ซึ่งเราไม่สามารถ Verify `supabase.co` ได้) Google จึงแสดงโดเมน `znrsjbevmrsvvrgvfbrl.supabase.co` บนหน้าล็อกอิน ทำให้ผู้เล่นรู้สึกไม่น่าเชื่อถือ

---

## 2. สถาปัตยกรรมใหม่ (วางโครงสร้างไว้แล้วใน Repo)

```text
[ผู้เล่นกดปุ่ม GoogleSignInButton]
        │
        ├─ มี VITE_GOOGLE_CLIENT_ID + โหลด Google Identity Services (GIS) สำเร็จ
        │    1. สร้างคู่ nonce ด้วย Web Crypto (rawNonce + SHA-256 hashedNonce)
        │    2. GIS เปิดหน้าต่างยืนยันตัวตน Google โดยตรง (แสดงชื่อแอป / tchaisil9-cmyk.github.io)
        │    3. ส่ง idToken + rawNonce → supabase.auth.signInWithIdToken({ provider: 'google', token, nonce })
        │    4. Supabase ตรวจสอบ SHA-256(rawNonce) อัตโนมัติ (ไม่ต้องแก้ค่าใน Supabase Dashboard)
        │
        └─ ยังไม่ได้ตั้งค่า VITE_GOOGLE_CLIENT_ID หรือเบราว์เซอร์บล็อกสคริปต์ GIS
             └─ Fallback อัตโนมัติไปที่ signInWithGoogle() (OAuth เดิม) ไม่มีพัง
```

### ไฟล์โครงสร้างที่สร้างและเตรียมพร้อมไว้แล้ว

| ไฟล์ | หน้าที่ | สถานะ |
|---|---|---|
| `src/vite-env.d.ts` | ประกาศตัวแปรสภาพแวดล้อม `VITE_GOOGLE_CLIENT_ID` | พร้อมแล้ว |
| `src/utils/googleIdentity.ts` | ตัวช่วย Google Identity Services: `createOAuthNoncePair()` (SHA-256), `loadGoogleIdentityScript()`, `renderGoogleSignInButton()` | พร้อมแล้ว |
| `src/utils/cloudService.ts` | เพิ่ม `signInWithGoogleIdToken(idToken, rawNonce)` คู่กับ `signInWithGoogle()` เดิม | พร้อมแล้ว |
| `src/components/common/GoogleSignInButton.tsx` | ปุ่มล็อกอิน Google แบบ Reusable รองรับ GIS + Fallback อัตโนมัติ (ภาษาไทยล้วน) | พร้อมแล้ว |
| `src/components/common/index.ts` | Export `GoogleSignInButton` | พร้อมแล้ว |
| `src/__tests__/googleIdentity.test.ts` | Unit test ตรวจ SHA-256 nonce และ guard เมื่อยังไม่ได้ตั้งค่า Supabase | พร้อมแล้ว |

---

## 3. สิ่งที่เจ้าของโปรเจกต์ต้องตั้งค่าใน Google Cloud Console (~1–2 นาที)

1. เข้า **Google Cloud Console → APIs & Services → Credentials**
2. เปิด **OAuth 2.0 Client ID** (Web application) ตัวเดิมที่ผูกไว้กับ Supabase
3. ในหัวข้อ **Authorized JavaScript origins** กด **+ Add URI** เพิ่ม:
   - `https://tchaisil9-cmyk.github.io`
   - `http://127.0.0.1:5173` *(สำหรับทดสอบบนเครื่อง)*
   - `http://localhost:5173` *(เผื่อเปิดผ่าน localhost)*
   - กด **Save**
4. คัดลอกค่า **Client ID** (ลงท้ายด้วย `.apps.googleusercontent.com` — เป็น public key ไม่ใช่ secret)
5. *(แนะนำ)* ไปที่ **Google Auth Platform → Branding (OAuth consent screen)**:
   - ตั้ง **App name** เป็น `ลิขิตฟ้า`
   - อัปโหลดโลโก้เกม (`public/apple-touch-icon.png` หรือ `public/favicon-64.png`)
6. **ไม่ต้องแก้อะไรใน Supabase Dashboard** (ตราบใดที่ Google Provider ใน Supabase Auth ใช้ Client ID เดียวกัน เพราะโค้ดส่ง SHA-256 nonce ตรงตามมาตรฐาน Supabase)

---

## 4. การตั้งค่าตัวแปรสภาพแวดล้อม (`.env.local`)

เพิ่มบรรทัดนี้ลงใน `.env.local` (ห้าม commit ไฟล์ `.env.local` ขึ้น Git):

```env
VITE_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID.apps.googleusercontent.com
```

---

## 5. แผนงานรอบถัดไป (Checklist สำหรับเปิดใช้งานจริง)

> เมื่อได้ `VITE_GOOGLE_CLIENT_ID` แล้ว สามารถให้เอเจนต์ทำต่อตามเช็กลิสต์นี้ได้ทันที:

- [ ] **Step 1 — Wire handler ใน `src/App.tsx`**
  - Import `signInWithGoogleIdToken` จาก `src/utils/cloudService.ts`
  - เพิ่ม `handleSignInGoogleIdToken(idToken: string, rawNonce: string)` เรียก `signInWithGoogleIdToken` และแสดง toast/alert ภาษาไทยหากเกิดข้อผิดพลาด
  - ส่ง prop `onSignInGoogleIdToken` ลงไปให้ `TitleScreen` และ `DrawerMenu` → `AccountCloudSection`
- [ ] **Step 2 — แทนที่ปุ่มเดิมด้วย `GoogleSignInButton`**
  - ใน `src/components/screens/TitleScreen.tsx` (ช่วงปุ่ม `เข้าสู่ระบบด้วย Google`) เปลี่ยนมาใช้ `<GoogleSignInButton variant="hero" gisTheme={theme === 'ink' ? 'filled_black' : 'outline'} onDirectCredential={onSignInGoogleIdToken} onFallbackOAuth={onSignInGoogle} />`
  - ใน `src/components/modals/AccountCloudSection.tsx` เปลี่ยนมาใช้ `<GoogleSignInButton variant="compact" ... />`
- [ ] **Step 3 — ตรวจสอบและ QA**
  - รัน `npm run typecheck`, `npm test`, `npm run build` ให้ผ่าน 0 error
  - ทดสอบบน Desktop (Chrome/Safari) และมือถือ iOS (`SFSafariViewController` / Safari) ทั้งธีม `xuan` (สว่าง) และ `ink` (มืด)
  - ตรวจสอบว่าหน้าล็อกอิน Google ไม่แสดง `znrsjbevmrsvvrgvfbrl.supabase.co` อีกต่อไป
  - ตรวจสอบกรณีปิดเน็ต/บล็อก `accounts.google.com/gsi/client` ว่า fallback กลับไปปุ่มเดิมได้ปกติ
- [ ] **Step 4 — ปล่อยเวอร์ชัน (เฉพาะเมื่อสั่ง `อัพขึ้น`)**
  - Bump เวอร์ชันตามกฎ `likhit-fah-dev` (`src/data/changelog.ts`, `package.json`, `src/utils/sentry.ts`, `public/sw.js`)
  - Build พร้อม `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_CLIENT_ID` แล้ว deploy ขึ้น `gh-pages`

---

## 6. ข้อควรระวังสำคัญ

- **iOS Safari / In-App Browser (เช่นเปิดลิงก์จาก LINE):** ต้องใช้ `google.accounts.id.renderButton(...)` (ซึ่งวางไว้ใน `GoogleSignInButton.tsx` แล้ว) **ห้าม**พึ่ง `google.accounts.id.prompt()` (One Tap) เพียงอย่างเดียว เพราะ iOS ITP มักบล็อก One Tap
- **Pure Thai UI:** ข้อความแจ้งเตือนและป้ายปุ่มทุกจุดต้องเป็นภาษาไทยล้วน ไม่มีตัวอักษรจีน และใช้เลขอารบิก (`0-9`) เท่านั้น
- **อย่าลบ `signInWithGoogle()` เดิม:** เก็บไว้เป็น fallback เสมอ
