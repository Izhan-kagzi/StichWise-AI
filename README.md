# 🧵 StitchWise AI
### AI-Powered Fabric Consumption & Meter Estimation

**StitchWise AI** is an intelligent fabric consumption estimation platform designed to help tailors, fashion designers, and garment manufacturers calculate the amount of fabric required for different clothing styles.

By combining machine learning, garment measurements, tailoring reference charts, and fabric-width analysis, StitchWise AI predicts fabric consumption with separate calculations for estimated usage, additional allowance, and recommended purchase quantity.

The goal is to make fabric estimation smarter, faster, and more consistent.

<p align="center">
  <a href="https://stich-wise-ai.vercel.app/">
    <img src="https://img.shields.io/badge/Live%20Demo-Try%20StitchWise%20AI-16A085?style=for-the-badge&logo=vercel&logoColor=white" />
  </a>
  <a href="https://github.com/Izhan-kagzi/Stich-Wise-AI">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github&logoColor=white" />
  </a>
</p>

---

## 🌐 Live Demo

🚀 **Try StitchWise AI:** https://stich-wise-ai.vercel.app/

---

## ✨ Key Features

### 🤖 AI-Powered Fabric Estimation
- Machine learning-based fabric consumption prediction.
- Estimates fabric requirements using body measurements.
- Garment-specific prediction models.
- Shape-constrained predictions for more consistent results.

### 👔 Multiple Garment Categories

**Upper Wear**
- Shirts (Half Sleeve / Full Sleeve)
- Kurta
- Sherwani
- Blazer
- Indo-Western
- Jodhpuri Jacket

**Bottom Wear**
- Pants
- Bell Bottom
- Narrow Pants
- Pajama
- Aligarh
- Salwaar

### 📏 Smart Measurement System
- Waist measurement
- Hip measurement
- Thigh measurement
- Knee measurement
- Hem opening
- Jhola (Crotch Depth)
- Garment Length

### 🧶 Fabric Width Intelligence
Supports different fabric widths, including:

- Shirting: 36, 44, 58 inches
- Suiting: 54, 58, 60 inches
- Custom fabric widths: 24–70 inches

### 📊 Detailed Estimation Results

The platform displays three separate values:

1. **Estimated Consumption** – Predicted fabric required for the garment.
2. **Additional Allowance** – Extra fabric allowance.
3. **Recommended Purchase** – Total fabric quantity recommended for purchase, rounded up to the nearest 5 cm.

Upper and bottom wear are calculated independently, with the total representing their combined consumption.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Python | Machine learning and backend logic |
| React.js | Frontend user interface |
| Vite | Frontend development and build tool |
| JavaScript | Fabric estimation engine |
| HTML5 | Web structure |
| CSS3 | Styling and responsive design |
| Machine Learning | Fabric consumption prediction |
| Gradient Boosting | Prediction model |
| NumPy / Pandas | Data processing |
| Scikit-learn | Model training and evaluation |
| Vercel | Application deployment |

---

## 🧠 Machine Learning Architecture

StitchWise AI uses a machine learning pipeline to estimate fabric consumption.

### How It Works

1. **Input Collection** – Users provide body measurements, garment styles, and fabric width.
2. **Feature Processing** – Measurement inputs are validated and transformed into model features.
3. **Reference Analysis** – Tailoring charts, baseline values, and additional allowances are considered.
4. **Machine Learning Prediction** – Gradient Boosting models estimate fabric consumption for individual garment styles.
5. **Allowance Calculation** – Additional fabric requirements are calculated.
6. **Final Recommendation** – Estimated consumption and allowance are combined to produce the recommended purchase quantity.

### Model Training

The project includes:
- Synthetic garment cutting data generation.
- Tailoring reference chart integration.
- Gradient Boosting models.
- Monotonic constraints for measurement and fabric-width relationships.
- Model evaluation and validation.
- CSV-based real-world training data import.

**Important:** The current model is trained using simulated cutting data and provisional tailoring charts. Its accuracy on real tailoring jobs has not yet been established.

---

## 📂 Project Structure

```text
Stich-Wise-AI/
│
├── build/                  # Build-related files
├── config/                 # Validation, baselines and allowances
├── data/
│   └── charts/             # Tailoring reference charts
│
├── docs/                   # Project documentation
├── public/                 # Static application assets
├── reports/                # Model evaluation reports
├── src/                    # Estimation engine and UI
├── templates/              # CSV templates for real data
├── tests/                  # Python and JavaScript tests
├── tools/                  # Utility and synchronization tools
├── web/                    # React + Vite frontend
│
├── build.py                # Application build script
├── charts.py               # Chart-based calculations
├── data_tools.py           # Data processing utilities
├── inference.py            # Model inference
├── model.json              # Trained machine learning model
├── predict.py              # Prediction CLI
├── reference.py            # Reference calculations
├── requirements.txt        # Python dependencies
├── schema.py               # Garment and measurement schema
├── simulator.py            # Synthetic data simulator
├── train_model.py          # Model training pipeline
└── vercel.json             # Vercel configuration
```

---

## 🚀 Deployment

StitchWise AI is configured for deployment using Vercel.

**Live Application:**

https://stich-wise-ai.vercel.app/

The React frontend is located in the `web/` directory. Refer to `web/README.md` for frontend-specific development and deployment instructions.

---

## ⚠️ Current Limitations

- Real-world prediction accuracy has not yet been validated.
- Current training data is primarily simulated.
- Pleats, pockets, waistbands, lining, pattern matching, and stripes are not included in the inputs.
- Fabric consumption depends on fabric width and garment construction.
- Additional allowances are based on simulated validation data and should not be interpreted as real-world confidence intervals.

StitchWise AI is currently a prototype intended for experimentation and further validation with real tailoring records.

---

## 🎯 Project Vision

StitchWise AI aims to modernize traditional fabric estimation through artificial intelligence and machine learning.

By combining tailoring knowledge with intelligent prediction models, the platform aims to reduce manual estimation effort, improve consistency, and help users make better fabric purchasing decisions.

**Measure Smarter. Estimate Better. Stitch Better.**

---

## 👨‍💻 Developer

**Izhan Kagzi**

Full-Stack Developer | AI & Technology Enthusiast

- GitHub: https://github.com/Izhan-kagzi
- Portfolio : https://izhankagzi.vercel.app

---

## ⭐ Support

If you find StitchWise AI interesting or useful, consider giving this repository a ⭐ on GitHub.

Feedback, suggestions, and contributions are always welcome!

---

<p align="center">
  <b>Built with ❤️ by Izhan Kagzi</b>
  <br />
  <i>StitchWise AI — Intelligent Fabric Estimation for Modern Tailoring.</i>
</p>
