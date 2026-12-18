# Birthdays — vCard to iCalendar Converter 🎂

Birthdays is a minimalist, high-end web application designed to transform your exported contact files (VCF) into organized calendar events (ICS). Built with a focus on privacy and "Apple-esque" design elegance, it allows you to sync birthdays across all your devices with smart features like automated age calculation.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/hero-dark.png">
  <img alt="Birthdays landing page" src="docs/screenshots/hero-light.png">
</picture>

## 📸 Screenshots

| 1. Upload | 2. Overview | 3. Done |
| :---: | :---: | :---: |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/upload-dark.png"><img alt="Upload a VCF file" src="docs/screenshots/upload-light.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png"><img alt="Preview found birthdays and choose a format" src="docs/screenshots/overview-light.png"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/done-dark.png"><img alt="Download the generated .ics file" src="docs/screenshots/done-light.png"></picture> |

<p align="center">
  <img alt="Mobile, light theme" src="docs/screenshots/mobile-light.png" width="240">
  &nbsp;&nbsp;
  <img alt="Mobile, dark theme" src="docs/screenshots/mobile-dark.png" width="240">
</p>

<sub>Screenshots use sample contacts. Images follow your GitHub light/dark theme.</sub>

## 🌟 Features

- **Privacy-First Architecture**: Your contact data never leaves your browser. All parsing and conversion happen locally on your device.
- **Smart Age Calculation**: Automatically calculate and include ages in event titles (e.g., "John's 30th Birthday").
- **Recurring Events**: Generate native `FREQ=YEARLY` events that work perfectly in Apple Calendar, Google Calendar, and Outlook.
- **Minimalist Aesthetic**: A polished UI inspired by modern design leaders like Linear and Apple, featuring "Natural Tones," glassmorphism accents, and fluid motion.
- **Responsive Design**: Seamlessly usable on desktop and mobile browsers.

## 🛠️ How it Works

1. **Export**: Export your contacts in `.vcf` format from your iPhone, Android, or Google Contacts.
2. **Upload**: Drag and drop the file into the Birthdays dashboard.
3. **Customize**: Choose between "Recurring" (standard yearly events) or "With Age" (calculates the milestone for a target year).
4. **Generate**: Download the resulting `.ics` file and open it—your calendar app handles the rest.


## ⚙️ Installation

Run locally.
```bash
npm install       # first time only
npm run dev
```

## 🧱 Tech Stack

- **Frontend**: React 19 + TypeScript
- **Styling**: Tailwind CSS 4 (using the "Natural Tones" theme)
- **Animations**: Motion (formerly Framer Motion)
- **Icons**: Lucide React
- **Libraries**:
  - `vcf`: For robust contact parsing and fallback regex handling.
  - `ics`: For standards-compliant iCalendar generation.

## 🔒 Privacy

We believe your contact list is one of your most private datasets. This website is a **client-side only tool**. There is no backend storage, no analytics tracking your personal details, and no data transmitted over the network.
