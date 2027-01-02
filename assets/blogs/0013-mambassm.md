---
id: 28b30727-8521-4637-acfc-4c48747e2fe2
title: Forecasting Bitcoin with Mamba State Space Models
date: '2025-05-17T00:00:00Z'
category: guide
featured: false
draft: false
tags:
- machine learning
- deep-learning
- state-space-models
description: Autoregressive Mamba2 state-space forecasting on 1-minute Bitcoin OHLCV bars in PyTorch Lightning, streaming litdata windows and cutting price MAPE nearly in half against a FlashAttention Transformer baseline.
image: /images/blogs/forecasting-bitcoin-with-mamba-state-space-models.webp
coverAspect: wide
coverCaption: 'MAMBA SSM · BTC-USD FORECAST TRACE & MAPE VS FLASHATTENTION (1.45% VS 2.42%)'
type: note
---
# Forecasting Bitcoin with Mamba State Space Models

*By Gabriel Navarro*<br/>
May 17, 2025

---

This post demonstrates how to forecast minute-by-minute Bitcoin OHLCV data using the **Mamba State Space Model (SSM)**—a linear-time, hardware-aware sequence model that rivals Transformers on long contexts. We’ll:

* **Build intuition** for state-space forecasting and why it excels on noisy financial series
* **Set up** your environment with `mamba-ssm` and key dependencies
* **Ingest & preprocess** Bitcoin data: log-scaling, z-scoring, and windowing
* **Define** a stacked Mamba2 architecture for autoregression
* **Train** with PyTorch Lightning: mixed-precision, gradient clipping, and scheduler tricks
* **Evaluate** via regression metrics and compare against a FlashAttention baseline

By the end, you’ll understand not just *how* to implement Mamba SSM, but *why* it works—and where to go next.

---

## 1. Why State-Space Models for Finance?

Traditional time-series methods (ARIMA, exponential smoothing) excel at short-range forecasts under stationarity, but struggle with latent dynamics and non-stationarity common in finance ([Medium][1]).

**State-space models** (SSMs) introduce hidden “state” vectors that evolve via linear or nonlinear dynamics, while observations are noisy functions of those states ([mfe.baruch.cuny.edu][2]). This separation of signal vs. noise yields:

* **Adaptive memory**: long-range dependencies learned without quadratic attention costs
* **Robustness**: explicit modeling of process & measurement noise
* **Interpretability**: clear transition vs. observation equations

SSMs have powered Kalman filters in control, robotics, and economics since the 1960s—yet only recently have they matched Transformers on raw sequence tasks ([arXiv][3]).

---

## 2. Introducing Mamba SSM

**Mamba** is a next-generation SSM that combines selective state updates with hardware-aware kernels, achieving linear time and memory complexity while retaining strong performance on language, audio, and genomic data ([arXiv][4]).

Key innovations:

1. **Selective state propagation**
2. **Control-theory inspired dynamics**
3. **Kernel fusion** akin to FlashAttention for GPU efficiency ([The Gradient][5])

Empirically, Mamba rivals or outperforms Transformers with 5× higher throughput at 2K–16K contexts ([Goomba Lab][6]) and exhibits Lyapunov stability under mixed precision ([arXiv][7]).

---

## 3. Installation & Setup

We recommend **Mamba** (fast Conda) to isolate dependencies:

```bash
# Install mamba in base
conda install -n base -c conda-forge mamba

# Create env & install PyTorch, Lightning, etc.
mamba create -n mamba-ssm python=3.10
conda activate mamba-ssm
mamba install pytorch lightning numpy pandas matplotlib \
             -c pytorch -c conda-forge
pip install mamba-ssm litdata kaggle
```

Verify your NVIDIA drivers + CUDA match your PyTorch build to leverage Mamba’s Triton kernels. See our MLContainer Lab for a full Dockerfile with FlashAttention, Triton, and Mamba ([MLContainer Lab][10]).

---

## 4. Data Sourcing & Preprocessing

We use the **mczielinski/bitcoin-historical-data** Kaggle dataset (1-min OHLCV) spanning multiple years, ideal for long-context models. Download via the Kaggle API:

```bash
kaggle datasets download mczielinski/bitcoin-historical-data \
  -f btcusd_1-min_data.csv -p ./datasets/   # requires Kaggle credentials
```

### Preprocessing Steps

1. **Log-transform prices** to stabilize variance
2. **Log₁ₚₗᵤₛ transform volume** to reduce skew
3. **Z-score** each feature:

   $$
     x' = \frac{x - \mu}{\sigma}
   $$
4. **Windowing** into 2 048-step sequences (75 % overlap)
5. **Mask** any window containing NaNs

We then stream and serialize with `litdata.optimize()`, producing \~100 k valid windows for training ([Medium][1]).

---

## 5. Model Architecture

```python
class Mamba2Model(pl.LightningModule):
    def __init__(…):
        super().__init__()
        self.in_proj = nn.Linear(5, 64)
        self.layers  = nn.ModuleList([
            Mamba2Layer(64,64,4,4,16,i) for i in range(4)
        ])
        self.out_proj = nn.Linear(64, 5)

    def forward(self, x):
        x = self.in_proj(x)
        for l in self.layers: x = l(x)
        return self.out_proj(x)
```

* **Input**: 5 features → 64-dim embedding
* **4× Mamba2 layers** (d\_state=64, d\_conv=4, expand=4, headdim=16)
* **Output**: 64 → 5 features
* **Loss**: Autoregressive Smooth L₁ + per-feature weighting (volume 0.25×)

This lean design eschews attention and MLP blocks—yet matches Transformers on nonlinear tasks ([Hugging Face][8]).

---

## 6. Training Loop

We leverage **PyTorch Lightning** for:

* **Autoregressive Huber loss** (shifted predictions)
* **AdamW** + **ReduceLROnPlateau**
* **Gradient clipping** (0.5)
* **Mixed precision** (`bf16-mixed`)
* **Batch size**: 32 × accumulation 8 → effective 256

```python
trainer = pl.Trainer(
    max_epochs=100,
    accelerator="gpu",
    devices=1,
    precision="bf16-mixed",
    accumulate_grad_batches=8,
    gradient_clip_val=0.5,
    callbacks=[
        EarlyStopping("val_loss", patience=10),
        ModelCheckpoint(monitor="val_loss", save_top_k=1),
    ],
)
trainer.fit(model, train_loader, val_loader)
```

### Loss Curves
<svg class="iso-svg" viewBox="0 0 720 332" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b13-scalars-title">
  <title id="b13-scalars-title">Mamba2 SSM — Training &amp; Validation Loss — training and validation loss curves</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Mamba2 SSM — Training &amp; Validation Loss</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">PyTorch Lightning · 1-min BTC-USD · 1,380 steps · stable generalization</text>
  <line x1="64.0" y1="252.6" x2="680.0" y2="252.6" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="256.1" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0.2</text>
  <line x1="64.0" y1="208.1" x2="680.0" y2="208.1" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="211.6" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0.4</text>
  <line x1="64.0" y1="163.7" x2="680.0" y2="163.7" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="167.2" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0.6</text>
  <line x1="64.0" y1="119.2" x2="680.0" y2="119.2" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="122.7" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0.8</text>
  <line x1="64.0" y1="74.7" x2="680.0" y2="74.7" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="57.0" y="78.2" text-anchor="end" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1.0</text>
  <line x1="84.8" y1="286.0" x2="84.8" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="84.8" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">0</text>
  <line x1="168.1" y1="286.0" x2="168.1" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="168.1" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">200</text>
  <line x1="251.3" y1="286.0" x2="251.3" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="251.3" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">400</text>
  <line x1="334.5" y1="286.0" x2="334.5" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="334.5" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">600</text>
  <line x1="417.8" y1="286.0" x2="417.8" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="417.8" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">800</text>
  <line x1="501.0" y1="286.0" x2="501.0" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="501.0" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1000</text>
  <line x1="584.3" y1="286.0" x2="584.3" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="584.3" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1200</text>
  <line x1="667.5" y1="286.0" x2="667.5" y2="290.0" stroke="var(--fig-axis)" stroke-width="1"/>
  <text x="667.5" y="302.0" text-anchor="middle" font-family="Geist Mono, monospace" font-size="9.5" fill="var(--fig-ink-muted)">1400</text>
  <line x1="64.0" y1="68.0" x2="64.0" y2="286.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <line x1="64.0" y1="286.0" x2="680.0" y2="286.0" stroke="var(--fig-axis)" stroke-width="1.2"/>
  <text x="372.0" y="318.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)">Training step</text>
  <text x="20.0" y="177.0" text-anchor="middle" font-size="10.5" font-weight="500" fill="var(--fig-ink-secondary)" transform="rotate(-90 20.0 177.0)">Huber loss</text>
  <path d="M92.0,77.9 L96.1,98.0 L100.2,189.7 L104.3,203.7 L108.4,213.1 L112.5,207.6 L116.6,223.6 L120.7,256.9 L124.8,264.9 L128.9,239.5 L133.0,190.0 L137.1,208.6 L141.2,233.5 L145.3,230.6 L149.4,242.1 L153.5,205.1 L157.6,268.2 L161.7,262.1 L165.8,265.0 L169.9,249.0 L174.0,263.5 L178.1,251.4 L182.2,248.2 L186.3,252.8 L190.4,258.0 L194.5,227.4 L198.6,245.3 L202.7,255.8 L210.9,251.3 L215.0,264.6 L219.1,237.9 L223.2,248.0 L227.3,265.6 L231.4,239.8 L235.5,247.7 L239.6,257.8 L243.7,270.4 L247.8,259.2 L251.9,214.0 L256.0,227.4 L260.1,254.8 L264.2,252.1 L268.3,270.8 L272.4,252.5 L276.5,247.8 L280.6,246.5 L284.7,266.5 L288.8,237.8 L292.9,246.0 L297.0,253.5 L301.1,258.8 L305.2,251.1 L309.3,260.5 L313.4,258.0 L317.5,258.8 L321.6,265.3 L325.7,258.5 L329.8,273.5 L333.9,244.6 L338.0,249.7 L342.1,251.8 L346.2,257.8 L350.3,255.8 L354.4,259.3 L358.5,256.5 L362.6,246.2 L366.7,247.0 L370.8,226.8 L374.9,259.4 L379.0,269.8 L383.1,272.7 L387.2,271.6 L391.3,269.7 L395.4,259.9 L399.5,258.5 L403.6,256.7 L407.7,252.9 L411.8,247.1 L415.9,250.0 L420.0,244.7 L424.1,244.1 L428.2,250.9 L432.3,256.4 L436.4,259.3 L440.5,263.5 L444.6,252.7 L448.7,271.0 L452.8,268.0 L456.9,258.3 L461.0,258.5 L465.1,250.9 L469.2,272.7 L473.3,266.6 L477.4,259.1 L481.5,258.3 L485.6,274.6 L489.7,269.4 L493.8,261.9 L497.9,255.5 L502.0,256.6 L506.1,252.8 L510.2,251.8 L514.3,259.1 L522.5,255.0 L526.6,269.0 L530.7,259.5 L534.8,271.7 L538.9,275.5 L543.0,269.0 L547.1,248.1 L551.2,249.6 L555.3,258.6 L559.3,257.1 L563.4,261.1 L567.5,274.5 L571.6,239.2 L575.7,252.2 L579.8,256.2 L583.9,257.5 L588.0,257.8 L592.1,261.0 L596.2,253.3 L600.3,275.2 L604.4,271.3 L608.5,273.5 L612.6,269.2 L616.7,260.8 L620.8,253.6 L624.9,254.9 L629.0,271.1 L633.1,258.6 L637.2,206.9 L641.3,256.1 L645.4,276.1 L649.5,240.3 L649.5,240.3" fill="none" stroke="var(--fig-teal)" stroke-width="1.8" stroke-linejoin="round" opacity="0.92"/>
  <path d="M105.5,203.8 L123.2,239.3 L140.8,245.9 L158.4,250.3 L176.0,253.3 L193.7,245.4 L211.3,249.7 L228.9,255.1 L246.6,257.2 L264.2,255.8 L281.8,257.4 L299.4,257.1 L317.1,247.8 L334.7,251.3 L352.3,251.9 L370.0,239.1 L387.6,258.0 L405.2,253.9 L422.8,248.2 L440.5,259.2 L458.1,260.3 L475.7,261.5 L493.3,261.3 L511.0,258.4 L528.6,259.2 L546.2,252.8 L563.9,260.9 L581.5,254.3 L599.1,257.6 L616.7,259.8 L634.4,253.2 L652.0,244.6" fill="none" stroke="var(--fig-coral)" stroke-width="2.2" stroke-linejoin="round"/>
  <circle cx="652.0" cy="244.6" r="4" fill="var(--fig-chartreuse)" stroke="var(--fig-bg)" stroke-width="1.3"/>
  <line x1="518" y1="54" x2="538" y2="54" stroke="var(--fig-teal)" stroke-width="2"/>
  <text x="543" y="57.5" font-size="10" fill="var(--fig-ink-secondary)">train_loss</text>
  <line x1="605" y1="54" x2="625" y2="54" stroke="var(--fig-coral)" stroke-width="2.2"/>
  <text x="630" y="57.5" font-size="10" fill="var(--fig-ink-secondary)">val_loss</text>
</svg>

The training (teal) and validation (coral) curves track closely, indicating stable generalization without heavy overfitting.

---

## 7. Evaluation & Baseline Comparison

After `trainer.test()`, we compute per-feature **MSE, RMSE, MAE, MAPE, R²** and compare against a FlashAttention Transformer trained on the same data.

|   Feature  | Mamba R² | Mamba MAPE (%) | FlashAttn R² | FlashAttn MAPE (%) |
| :--------: | :------: | -------------: | -----------: | -----------------: |
|  **Close** |  0.9901  |           1.45 |       0.8242 |               2.42 |
|  **Open**  |  0.9903  |           1.31 |       0.9900 |               2.54 |
|  **High**  |  0.9918  |           1.09 |       0.9918 |               2.47 |
|   **Low**  |  0.9799  |           1.27 |       0.9798 |               3.48 |
| **Volume** |  0.1692  |         330.00 |       0.1692 |             393.19 |

Mamba matches or slightly exceeds FlashAttention on price series, cutting percentage errors nearly in half—and both struggle on noisy volume ([Maarten Grootendorst Substack][9]).

<svg class="iso-svg" viewBox="0 0 720 514" xmlns="http://www.w3.org/2000/svg" font-family="Geist Sans, system-ui, sans-serif" font-size="12" role="img" aria-labelledby="b13-preds-title">
  <title id="b13-preds-title">Mamba2 SSM — OHLCV Predictions vs Actual — multi-feature OHLCV predictions versus actuals</title>
  <text x="360" y="26" text-anchor="middle" font-size="14.5" font-weight="600" fill="var(--fig-ink)">Mamba2 SSM — OHLCV Predictions vs Actual</text>
  <text x="360" y="44" text-anchor="middle" font-size="10.5" fill="var(--fig-ink-muted)">Close R² = 0.9901 (MAPE 1.45%) · Volume R² = 0.1692</text>
  <line x1="518" y1="53" x2="538" y2="53" stroke="var(--fig-slate)" stroke-width="1.8" stroke-dasharray="4 2"/>
  <text x="543" y="56.5" font-size="9.5" fill="var(--fig-ink-muted)">Actual</text>
  <line x1="596" y1="53" x2="616" y2="53" stroke="var(--fig-teal)" stroke-width="1.8"/>
  <text x="621" y="56.5" font-size="9.5" fill="var(--fig-ink-muted)">Predicted</text>
  <rect x="74" y="68" width="618" height="68" rx="4" fill="var(--fig-surface)" stroke="var(--fig-grid)" stroke-width="1"/>
  <line x1="74" y1="102.0" x2="692" y2="102.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="64" y="105.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="10" font-weight="600" fill="var(--fig-ink-secondary)">Open</text>
  <path d="M102.1,115.2 L102.1,115.2 L109.0,115.5 L109.2,115.8 L112.0,115.6 L119.7,115.7 L120.5,115.2 L121.0,115.8 L121.3,115.5 L136.1,115.8 L139.2,115.7 L142.5,115.8 L151.5,115.6 L155.1,115.9 L157.6,115.2 L159.2,115.2 L160.3,115.6 L166.1,115.2 L170.2,115.6 L174.0,115.6 L176.2,115.9 L176.5,115.9 L179.0,115.2 L181.7,115.5 L188.3,115.6 L188.6,116.2 L190.5,115.7 L192.2,115.8 L193.5,115.2 L195.5,115.4 L197.6,115.9 L198.2,116.1 L199.3,116.2 L201.8,115.2 L202.3,115.8 L203.4,115.3 L204.5,115.8 L208.1,115.6 L208.4,116.2 L209.7,116.2 L211.4,115.0 L211.7,115.3 L213.3,116.2 L213.9,116.4 L214.7,116.9 L218.8,116.8 L219.6,117.2 L220.2,117.1 L222.1,116.8 L222.4,116.8 L223.5,116.5 L225.4,116.8 L226.8,116.3 L229.0,116.4 L229.2,117.0 L232.0,116.6 L232.2,117.0 L236.6,116.8 L239.1,116.6 L239.4,116.4 L241.6,117.0 L248.4,116.6 L252.3,116.2 L254.2,116.2 L254.5,116.9 L257.8,116.5 L267.9,116.3 L268.2,116.2 L273.2,115.9 L274.0,115.9 L287.4,116.2 L289.4,115.9 L293.5,115.9 L294.9,115.9 L296.8,115.7 L299.2,115.7 L299.5,115.4 L303.4,115.4 L307.2,115.8 L310.2,115.8 L310.8,115.9 L313.8,115.7 L314.6,115.4 L315.7,115.0 L317.1,115.7 L317.4,115.5 L319.0,115.7 L320.4,115.7 L321.5,115.5 L322.6,114.9 L323.1,115.4 L325.9,115.4 L326.2,115.2 L327.3,115.4 L333.8,115.6 L334.4,115.6 L334.9,115.8 L337.7,115.9 L339.9,115.2 L347.9,115.5 L349.8,115.1 L351.1,115.1 L352.8,114.8 L354.2,115.0 L355.3,114.6 L355.8,114.6 L363.5,115.1 L367.1,115.1 L367.3,115.0 L375.9,115.0 L386.8,114.6 L398.9,114.7 L399.2,114.7 L415.1,114.7 L416.5,114.3 L418.7,114.6 L425.6,114.3 L426.4,114.3 L432.2,114.1 L436.8,114.2 L440.4,114.1 L440.9,114.4 L442.3,114.0 L444.8,114.1 L449.5,113.7 L457.1,113.8 L459.1,114.6 L459.9,114.2 L460.2,114.4 L461.8,114.3 L489.3,113.9 L489.8,113.9 L490.1,114.1 L495.9,113.9 L500.0,114.1 L500.8,114.0 L505.2,114.3 L505.7,114.2 L507.7,114.0 L508.2,114.0 L513.4,114.0 L519.7,114.3 L521.7,113.9 L526.3,113.8 L527.2,114.3 L528.0,114.0 L529.1,114.4 L531.3,113.8 L531.8,114.5 L532.1,114.5 L532.9,114.9 L538.1,114.4 L541.4,114.2 L543.9,113.8 L544.2,114.1 L545.0,113.6 L546.1,114.0 L548.3,114.1 L551.1,113.6 L556.0,113.5 L559.6,113.7 L564.8,113.5 L565.1,113.8 L566.4,113.4 L567.3,114.2 L574.1,113.9 L576.9,114.6 L577.1,114.5 L577.7,114.6 L579.1,114.5 L587.8,114.7 L588.4,114.7 L594.7,114.7 L596.1,114.5 L596.6,114.7 L597.5,114.5 L602.9,114.8 L603.8,114.9 L605.7,114.1 L607.1,114.0 L608.4,114.7 L608.7,114.5 L614.8,115.0 L617.2,114.8 L617.5,114.5 L619.2,114.8 L626.3,114.3 L627.9,114.4 L628.2,113.3 L630.7,114.1 L631.8,113.2 L634.0,114.0 L637.3,113.3 L638.6,113.6 L639.7,113.4 L651.0,113.8 L651.3,113.1 L653.5,113.5 L660.6,114.1 L661.4,114.5 L663.9,113.8 L663.9,113.8" fill="none" stroke="var(--fig-slate)" stroke-width="1.3" opacity="0.85"/>
  <path d="M102.1,74.7 L102.1,74.7 L102.6,112.9 L107.6,99.3 L110.6,115.6 L114.2,99.3 L120.5,118.4 L121.0,115.6 L122.1,102.0 L127.9,102.0 L133.7,110.2 L135.0,99.3 L136.1,115.6 L140.0,102.0 L141.6,107.5 L145.8,102.0 L149.3,112.9 L153.4,104.7 L157.0,115.6 L159.8,115.6 L162.0,102.0 L163.3,102.0 L166.1,110.2 L171.6,102.0 L173.8,123.8 L175.4,118.4 L178.4,102.0 L179.0,102.0 L183.6,110.2 L185.0,104.7 L189.4,112.9 L191.1,104.7 L194.4,115.6 L195.7,104.7 L200.4,123.8 L200.7,121.1 L202.6,110.2 L206.4,110.2 L211.4,126.5 L211.9,121.1 L213.0,110.2 L217.7,104.7 L219.1,118.4 L222.6,115.6 L225.9,104.7 L229.0,102.0 L229.5,110.2 L234.2,102.0 L239.1,110.2 L239.7,115.6 L241.0,104.7 L246.0,102.0 L251.7,118.4 L253.1,118.4 L256.4,102.0 L258.3,107.5 L259.4,102.0 L266.0,104.7 L269.6,121.1 L269.9,112.9 L271.5,102.0 L275.1,104.7 L278.7,112.9 L280.0,115.6 L281.1,104.7 L286.6,102.0 L291.6,126.5 L292.1,115.6 L293.8,102.0 L297.6,102.0 L300.3,110.2 L305.0,102.0 L307.2,118.4 L309.4,102.0 L311.1,115.6 L313.3,104.7 L313.8,118.4 L318.7,104.7 L321.5,121.1 L325.3,112.9 L328.6,102.0 L329.2,104.7 L333.8,115.6 L334.9,112.9 L336.3,102.0 L340.7,112.9 L342.1,102.0 L347.9,102.0 L353.3,118.4 L353.9,123.8 L355.8,99.3 L359.1,102.0 L363.0,107.5 L363.8,110.2 L365.2,102.0 L372.0,110.2 L373.4,102.0 L377.5,102.0 L379.2,112.9 L382.7,102.0 L385.7,110.2 L390.7,112.9 L392.6,102.0 L393.7,110.2 L394.3,99.3 L400.0,110.2 L401.1,102.0 L412.7,99.3 L414.3,115.6 L416.2,104.7 L416.5,118.4 L422.3,112.9 L424.5,99.3 L428.3,126.5 L430.5,99.3 L431.3,99.3 L433.0,104.7 L436.5,99.3 L441.2,118.4 L442.3,107.5 L446.2,99.3 L447.5,110.2 L451.6,96.5 L453.8,110.2 L455.2,96.5 L458.8,102.0 L459.3,115.6 L463.7,107.5 L464.3,99.3 L472.5,96.5 L474.2,110.2 L476.9,112.9 L478.3,99.3 L481.6,99.3 L483.5,118.4 L486.0,110.2 L487.9,102.0 L491.7,99.3 L496.7,115.6 L497.5,112.9 L501.9,99.3 L504.9,112.9 L506.0,102.0 L510.7,99.3 L513.2,115.6 L514.8,118.4 L515.9,99.3 L517.8,115.6 L522.5,99.3 L523.9,102.0 L525.5,118.4 L528.5,102.0 L532.4,121.1 L532.9,129.3 L535.4,99.3 L539.0,104.7 L543.1,118.4 L545.0,129.3 L547.2,102.0 L551.3,99.3 L551.6,118.4 L554.9,112.9 L556.0,102.0 L560.9,102.0 L564.8,112.9 L567.3,115.6 L569.7,99.3 L573.8,102.0 L575.2,121.1 L578.5,123.8 L580.7,102.0 L584.0,104.7 L584.8,121.1 L588.4,112.9 L593.9,104.7 L595.0,102.0 L596.9,115.6 L601.0,118.4 L603.5,104.7 L606.2,99.3 L610.4,112.9 L613.9,123.8 L615.3,104.7 L617.2,102.0 L619.4,115.6 L621.6,102.0 L627.1,115.6 L628.2,123.8 L630.7,96.5 L633.2,112.9 L635.6,99.3 L639.2,118.4 L639.7,99.3 L643.9,99.3 L645.8,118.4 L649.4,99.3 L651.8,115.6 L654.3,99.3 L657.0,110.2 L660.3,104.7 L660.6,118.4 L663.9,118.4" fill="none" stroke="var(--fig-teal)" stroke-width="1.25" opacity="0.9"/>
  <rect x="74" y="154" width="618" height="68" rx="4" fill="var(--fig-surface)" stroke="var(--fig-grid)" stroke-width="1"/>
  <line x1="74" y1="188.0" x2="692" y2="188.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="64" y="191.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="10" font-weight="600" fill="var(--fig-ink-secondary)">High</text>
  <path d="M102.1,183.5 L102.1,183.5 L109.2,184.4 L109.8,184.3 L111.7,184.1 L120.5,183.6 L121.0,184.4 L132.6,183.7 L136.1,184.4 L138.9,184.4 L139.2,184.3 L154.3,184.1 L155.1,184.5 L155.6,184.5 L156.7,183.7 L157.3,183.5 L160.3,184.1 L164.4,184.1 L165.8,183.5 L166.9,183.5 L171.8,184.3 L173.2,182.9 L176.2,184.5 L177.6,183.6 L180.6,184.1 L181.7,184.0 L188.6,184.9 L189.1,184.9 L190.2,184.3 L193.3,183.6 L196.3,184.0 L196.8,183.9 L198.2,184.8 L198.7,184.9 L200.7,183.8 L202.3,184.4 L204.0,183.6 L204.2,184.2 L207.0,183.5 L207.5,183.9 L208.6,184.2 L209.7,185.0 L210.8,183.1 L211.7,183.5 L213.9,185.2 L214.9,185.6 L216.0,186.1 L218.0,185.6 L219.1,186.2 L219.6,186.4 L221.0,185.9 L222.1,185.8 L223.5,185.3 L225.4,185.8 L226.5,185.1 L228.7,185.1 L229.2,186.1 L232.0,185.6 L232.2,186.1 L237.2,185.8 L239.1,185.2 L241.3,185.3 L241.6,186.1 L249.5,185.5 L250.9,185.2 L251.2,185.2 L252.0,184.9 L254.2,184.9 L254.5,186.0 L258.9,185.3 L269.3,184.5 L270.1,184.5 L273.4,184.6 L274.5,184.5 L287.4,184.9 L288.3,184.6 L288.5,184.5 L292.1,184.6 L295.1,184.3 L297.6,184.3 L299.2,183.9 L305.8,183.9 L307.2,184.3 L310.8,183.8 L311.3,184.4 L313.8,184.2 L315.7,183.2 L318.5,183.9 L320.4,184.3 L322.0,184.0 L322.3,183.2 L324.0,183.8 L325.3,183.9 L326.2,183.4 L332.5,184.0 L332.7,183.8 L337.4,184.5 L338.8,184.5 L339.6,183.5 L348.4,183.8 L351.1,183.2 L355.0,182.7 L356.1,183.2 L362.7,183.1 L363.5,183.5 L370.9,183.4 L375.3,183.1 L377.8,183.2 L378.1,182.7 L398.9,182.8 L399.2,182.9 L415.4,182.7 L418.7,182.3 L419.8,182.5 L425.0,182.0 L427.8,182.3 L431.9,182.0 L433.5,182.1 L440.4,181.9 L444.0,182.0 L447.3,181.6 L449.2,181.4 L449.7,181.5 L458.8,181.5 L459.6,182.2 L489.0,181.7 L490.1,181.9 L495.3,181.9 L495.6,181.7 L500.0,181.9 L500.3,181.8 L506.0,182.1 L506.3,181.8 L507.9,181.9 L514.0,181.8 L519.5,182.2 L520.0,181.8 L521.1,181.8 L523.3,181.5 L523.9,181.5 L527.2,181.7 L528.8,181.7 L529.6,182.3 L531.0,181.5 L532.4,182.7 L533.8,183.0 L537.6,182.1 L539.0,182.4 L541.4,181.7 L542.3,181.9 L542.8,181.5 L543.9,180.7 L546.1,181.8 L549.1,181.6 L550.5,181.0 L555.7,181.0 L556.5,181.3 L558.7,181.0 L559.6,181.4 L564.2,181.0 L565.1,181.6 L566.2,181.0 L567.3,182.1 L567.8,181.6 L575.5,182.3 L575.8,182.2 L576.9,182.7 L578.2,182.5 L582.9,182.7 L584.3,182.7 L587.6,182.8 L588.1,182.9 L595.8,182.5 L596.6,182.8 L597.5,182.0 L599.7,182.6 L602.7,182.9 L603.8,183.0 L605.4,181.9 L606.8,181.8 L608.4,182.8 L615.6,183.3 L617.2,182.5 L618.9,182.8 L626.0,182.0 L626.3,182.3 L627.9,180.8 L630.1,182.0 L631.8,180.7 L634.0,181.9 L636.2,180.8 L638.4,181.3 L638.9,180.6 L645.2,180.4 L647.4,181.1 L650.7,181.3 L651.3,180.5 L652.7,180.7 L659.5,181.7 L661.2,182.5 L663.6,181.5 L663.9,181.5" fill="none" stroke="var(--fig-slate)" stroke-width="1.3" opacity="0.85"/>
  <path d="M102.1,191.9 L102.4,215.3 L102.9,160.7 L107.3,164.6 L110.1,184.1 L113.9,164.6 L120.2,188.0 L121.0,188.0 L122.1,168.5 L126.0,168.5 L126.3,172.4 L134.8,168.5 L136.7,188.0 L138.1,168.5 L141.6,176.3 L143.6,168.5 L149.9,188.0 L150.7,172.4 L152.1,188.0 L155.6,176.3 L157.3,188.0 L160.9,180.2 L162.2,168.5 L167.2,172.4 L169.4,184.1 L173.2,172.4 L173.8,191.9 L177.1,184.1 L178.4,168.5 L183.6,184.1 L185.0,172.4 L189.4,184.1 L190.0,172.4 L194.9,172.4 L196.3,195.8 L198.2,191.9 L199.3,180.2 L204.8,191.9 L207.3,180.2 L210.6,180.2 L211.4,191.9 L215.2,191.9 L217.7,176.3 L219.9,188.0 L221.8,176.3 L225.1,172.4 L227.0,184.1 L232.2,180.2 L234.2,168.5 L237.5,172.4 L239.7,184.1 L246.0,168.5 L251.7,188.0 L253.1,184.1 L256.4,168.5 L259.4,168.5 L264.9,184.1 L266.0,172.4 L267.1,188.0 L271.5,168.5 L273.4,180.2 L278.7,184.1 L278.9,172.4 L284.7,188.0 L287.2,172.4 L288.3,188.0 L289.9,176.3 L296.0,184.1 L297.9,168.5 L300.6,168.5 L303.4,188.0 L305.3,168.5 L308.0,191.9 L312.4,172.4 L313.8,188.0 L316.5,188.0 L318.5,172.4 L321.5,191.9 L325.6,172.4 L327.0,184.1 L328.6,172.4 L331.4,172.4 L333.8,184.1 L336.3,168.5 L340.2,184.1 L341.5,176.3 L341.8,168.5 L351.1,168.5 L353.6,191.9 L354.2,195.8 L358.0,168.5 L358.8,168.5 L363.5,184.1 L366.5,168.5 L372.0,180.2 L375.9,168.5 L379.2,184.1 L380.0,180.2 L382.5,168.5 L387.9,168.5 L390.7,184.1 L392.1,180.2 L394.0,168.5 L397.6,168.5 L399.2,180.2 L404.7,168.5 L408.5,180.2 L412.4,168.5 L414.3,188.0 L416.5,191.9 L417.6,172.4 L420.9,168.5 L422.3,184.1 L428.3,199.7 L428.9,168.5 L430.0,180.2 L430.2,164.6 L439.0,164.6 L441.2,184.1 L446.2,164.6 L448.1,180.2 L451.4,164.6 L453.0,180.2 L453.8,180.2 L454.9,164.6 L459.9,191.9 L461.8,164.6 L463.7,176.3 L465.1,164.6 L472.8,164.6 L474.2,184.1 L475.3,168.5 L476.6,180.2 L481.9,164.6 L483.5,191.9 L485.1,184.1 L487.1,172.4 L489.8,180.2 L491.7,164.6 L495.3,168.5 L496.7,184.1 L500.0,180.2 L501.9,164.6 L505.5,184.1 L506.0,168.5 L510.1,168.5 L513.4,184.1 L514.8,188.0 L516.7,164.6 L521.1,184.1 L522.5,164.6 L525.2,168.5 L527.2,188.0 L533.5,199.7 L535.1,168.5 L541.4,168.5 L542.8,184.1 L545.0,207.5 L545.6,164.6 L550.8,191.9 L551.3,164.6 L553.5,164.6 L555.2,180.2 L558.7,168.5 L559.6,176.3 L568.1,188.0 L568.4,168.5 L570.5,164.6 L574.9,188.0 L576.6,180.2 L577.4,191.9 L581.0,168.5 L585.1,191.9 L587.6,188.0 L590.0,172.4 L591.4,184.1 L595.3,168.5 L599.7,172.4 L601.0,188.0 L603.2,180.2 L603.5,172.4 L609.0,172.4 L613.1,188.0 L614.8,195.8 L617.2,168.5 L619.2,184.1 L621.1,168.5 L628.2,203.6 L628.8,164.6 L629.0,195.8 L631.2,164.6 L635.9,164.6 L639.2,199.7 L642.2,164.6 L645.8,188.0 L649.4,164.6 L651.8,184.1 L653.5,180.2 L654.3,164.6 L659.5,168.5 L660.9,195.8 L663.9,184.1" fill="none" stroke="var(--fig-teal)" stroke-width="1.25" opacity="0.9"/>
  <rect x="74" y="240" width="618" height="68" rx="4" fill="var(--fig-surface)" stroke="var(--fig-grid)" stroke-width="1"/>
  <line x1="74" y1="274.0" x2="692" y2="274.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="64" y="277.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="10" font-weight="600" fill="var(--fig-ink-secondary)">Low</text>
  <path d="M102.1,265.2 L102.1,265.2 L109.0,265.7 L112.0,265.5 L119.4,265.7 L119.9,265.7 L120.5,265.3 L121.3,265.5 L132.6,265.7 L138.9,265.7 L145.5,265.6 L152.1,265.6 L154.8,265.8 L157.3,265.9 L157.6,265.3 L158.9,265.3 L159.2,265.9 L165.0,265.5 L166.1,265.2 L168.8,265.3 L169.1,266.1 L171.6,265.7 L173.5,265.5 L176.5,265.8 L179.0,265.2 L180.4,265.5 L181.7,265.5 L188.0,265.5 L188.3,266.0 L191.3,265.7 L193.5,265.3 L195.5,265.4 L196.6,265.8 L197.9,266.0 L200.4,265.5 L201.8,265.3 L202.0,265.7 L203.1,265.3 L204.2,265.9 L204.5,266.0 L205.3,265.8 L206.2,265.5 L208.6,266.0 L210.8,266.5 L211.4,265.1 L212.8,265.8 L215.5,266.6 L218.5,266.6 L219.6,266.9 L221.0,266.7 L222.6,266.3 L224.8,266.2 L225.1,266.4 L226.8,266.1 L229.0,266.6 L231.7,266.3 L232.0,266.6 L237.5,266.5 L239.1,266.3 L239.4,266.1 L241.3,266.6 L249.3,266.3 L250.6,266.5 L252.6,266.2 L253.9,266.0 L254.2,266.5 L267.9,266.1 L268.2,266.0 L272.6,265.7 L274.5,265.7 L287.2,266.0 L287.7,265.9 L293.5,265.7 L294.3,265.7 L296.8,265.6 L300.9,265.5 L303.4,265.4 L305.3,265.4 L307.2,265.7 L308.3,265.6 L310.8,265.8 L313.5,266.1 L314.9,265.4 L315.5,265.9 L315.7,265.4 L317.4,265.4 L318.7,265.9 L320.7,265.6 L322.6,265.0 L323.4,265.3 L323.7,265.5 L326.2,265.3 L326.4,265.6 L333.3,265.4 L333.6,265.9 L334.4,265.6 L337.1,265.7 L339.1,265.7 L339.9,265.2 L347.9,265.5 L349.8,265.1 L352.8,264.9 L353.3,265.4 L354.2,265.1 L355.3,264.8 L355.8,264.8 L363.2,265.2 L367.1,265.2 L375.6,265.0 L375.9,265.0 L386.8,264.8 L398.9,264.9 L416.0,264.8 L416.5,264.6 L418.4,264.8 L419.0,264.5 L419.8,264.7 L440.9,264.7 L441.2,264.3 L442.3,264.3 L443.7,264.7 L447.5,264.2 L449.5,264.1 L457.1,264.1 L458.8,264.8 L459.1,264.8 L459.9,264.5 L461.0,264.5 L488.4,264.6 L489.3,264.2 L490.1,264.4 L493.1,264.4 L495.9,264.2 L499.4,264.3 L503.0,264.8 L504.4,264.8 L504.9,264.3 L505.7,264.5 L507.7,264.3 L519.7,264.5 L524.1,264.1 L524.7,264.1 L526.3,264.7 L527.4,264.3 L529.1,264.7 L530.7,264.2 L531.3,264.8 L531.8,264.7 L532.9,265.0 L537.6,264.9 L541.4,264.4 L543.6,264.1 L543.9,264.4 L544.2,264.6 L545.0,264.0 L546.1,264.4 L549.1,264.2 L552.7,263.9 L555.7,264.2 L556.3,263.9 L559.3,264.1 L564.5,264.1 L566.2,264.2 L566.4,263.9 L567.0,264.5 L570.3,264.2 L574.1,264.6 L574.9,264.6 L575.8,264.8 L581.3,264.7 L587.8,264.8 L596.1,264.7 L596.6,264.9 L600.5,264.8 L603.5,265.0 L604.6,264.8 L605.7,264.4 L607.1,264.3 L608.2,264.8 L611.2,264.8 L614.8,265.1 L617.2,265.0 L617.5,264.7 L618.9,265.0 L626.3,264.6 L627.9,264.6 L628.2,263.7 L629.9,264.4 L634.3,264.3 L636.2,264.3 L636.4,263.8 L638.9,264.5 L640.6,263.9 L646.1,263.9 L651.0,264.1 L651.3,263.6 L655.7,263.9 L657.6,264.1 L660.6,264.7 L661.2,264.7 L663.9,264.1 L663.9,264.1" fill="none" stroke="var(--fig-slate)" stroke-width="1.3" opacity="0.85"/>
  <path d="M102.1,248.8 L102.1,248.8 L102.4,301.3 L107.6,261.4 L109.5,265.6 L113.1,261.4 L119.9,267.7 L129.8,261.4 L132.8,265.6 L136.7,265.6 L137.8,261.4 L144.1,261.4 L144.4,263.5 L151.0,259.3 L152.1,267.7 L153.7,267.7 L154.3,263.5 L159.2,261.4 L159.8,265.6 L166.1,265.6 L170.2,259.3 L173.8,271.9 L174.0,257.2 L177.1,267.7 L179.0,261.4 L183.4,261.4 L183.6,265.6 L187.8,265.6 L190.2,261.4 L194.4,261.4 L196.3,271.9 L200.1,265.6 L201.5,269.8 L204.8,269.8 L205.1,265.6 L210.3,269.8 L211.7,261.4 L214.7,269.8 L214.9,263.5 L220.4,269.8 L221.8,261.4 L224.8,267.7 L228.4,261.4 L229.2,265.6 L234.2,261.4 L234.4,263.5 L234.7,261.4 L239.4,261.4 L240.5,267.7 L243.0,265.6 L244.6,261.4 L250.6,263.5 L251.2,267.7 L256.1,261.4 L258.3,265.6 L267.1,267.7 L268.2,261.4 L270.1,267.7 L271.0,261.4 L277.6,261.4 L278.7,267.7 L279.8,263.5 L280.0,267.7 L285.5,267.7 L287.2,261.4 L290.7,267.7 L293.2,261.4 L296.0,265.6 L297.6,261.4 L305.3,261.4 L307.2,269.8 L311.1,267.7 L312.7,259.3 L314.4,267.7 L314.9,263.5 L319.6,261.4 L321.5,269.8 L325.3,267.7 L325.9,261.4 L331.1,261.4 L334.1,267.7 L335.8,261.4 L340.2,267.7 L342.4,261.4 L349.0,265.6 L351.1,261.4 L353.6,269.8 L355.8,257.2 L357.7,263.5 L361.0,261.4 L363.8,265.6 L371.2,265.6 L371.7,261.4 L378.6,265.6 L378.9,261.4 L386.6,261.4 L386.8,265.6 L393.7,259.3 L399.2,265.6 L400.8,261.4 L408.5,265.6 L412.1,259.3 L413.5,265.6 L416.2,261.4 L416.5,269.8 L422.0,261.4 L422.3,267.7 L428.3,271.9 L429.7,255.1 L432.2,261.4 L432.4,259.3 L438.7,257.2 L442.3,265.6 L443.4,259.3 L444.0,265.6 L447.5,263.5 L449.2,257.2 L453.0,263.5 L453.8,257.2 L459.3,269.8 L459.6,255.1 L461.5,263.5 L462.4,259.3 L466.8,259.3 L470.3,265.6 L472.0,259.3 L474.2,265.6 L476.4,263.5 L476.6,259.3 L483.5,267.7 L484.1,257.2 L484.9,257.2 L486.0,265.6 L489.5,265.6 L490.1,259.3 L494.2,263.5 L494.5,259.3 L498.6,265.6 L499.4,259.3 L503.3,265.6 L503.8,261.4 L510.7,259.3 L511.8,265.6 L514.8,265.6 L516.2,257.2 L518.1,259.3 L521.1,265.6 L524.7,259.3 L526.6,267.7 L530.2,259.3 L531.6,271.9 L532.1,259.3 L532.4,274.0 L540.1,265.6 L541.7,259.3 L545.0,276.1 L545.6,250.9 L551.1,276.1 L551.3,246.7 L556.0,265.6 L556.5,257.2 L561.8,259.3 L564.8,265.6 L567.0,259.3 L567.3,267.7 L570.3,259.3 L571.9,265.6 L575.8,263.5 L576.0,269.8 L579.9,267.7 L580.7,261.4 L585.6,263.5 L586.7,267.7 L590.6,261.4 L592.0,267.7 L594.7,261.4 L597.7,267.7 L601.6,261.4 L602.4,269.8 L605.1,263.5 L609.0,259.3 L610.1,261.4 L613.7,269.8 L614.8,274.0 L615.3,261.4 L618.9,261.4 L619.4,265.6 L628.5,280.3 L628.8,246.7 L631.2,259.3 L632.9,265.6 L639.2,269.8 L639.7,250.9 L640.8,257.2 L645.8,265.6 L646.6,265.6 L649.9,259.3 L652.4,267.7 L654.3,257.2 L660.9,271.9 L661.2,257.2 L663.9,263.5" fill="none" stroke="var(--fig-teal)" stroke-width="1.25" opacity="0.9"/>
  <rect x="74" y="326" width="618" height="68" rx="4" fill="var(--fig-surface)" stroke="var(--fig-grid)" stroke-width="1"/>
  <line x1="74" y1="360.0" x2="692" y2="360.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="64" y="363.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="10" font-weight="600" fill="var(--fig-ink-secondary)">Close</text>
  <path d="M102.1,346.1 L102.1,346.1 L109.0,346.5 L119.1,346.4 L119.4,346.5 L120.5,346.2 L120.8,346.5 L132.6,346.2 L132.8,346.4 L154.8,346.5 L157.0,346.2 L157.3,346.6 L159.5,346.2 L160.3,346.4 L165.0,346.2 L165.8,346.1 L170.2,346.3 L171.3,346.3 L171.6,346.4 L173.2,345.9 L176.5,346.5 L178.7,346.2 L179.3,346.2 L180.4,346.3 L188.3,346.6 L190.0,346.5 L193.3,346.2 L196.3,346.4 L196.6,346.3 L197.4,346.4 L197.6,346.6 L200.1,346.5 L200.9,346.2 L201.5,346.2 L202.0,346.4 L203.1,346.2 L204.0,346.5 L204.5,346.2 L204.8,346.7 L207.5,346.3 L208.1,346.7 L208.4,346.3 L209.2,346.7 L210.8,347.0 L211.1,346.0 L211.7,346.2 L213.3,346.6 L213.6,347.0 L215.8,347.1 L218.0,346.9 L219.1,347.2 L220.4,347.1 L221.8,346.9 L222.1,346.9 L224.6,346.7 L225.1,346.9 L226.8,346.7 L228.7,346.7 L229.0,347.0 L232.0,347.1 L237.5,346.8 L239.1,346.7 L241.3,347.1 L243.0,346.9 L249.8,346.8 L250.6,346.9 L251.7,346.6 L253.9,346.6 L254.2,347.0 L257.8,346.8 L267.9,346.6 L270.7,346.5 L287.2,346.6 L288.0,346.5 L295.7,346.4 L296.0,346.4 L305.3,346.3 L305.8,346.3 L310.5,346.5 L310.8,346.2 L311.1,346.5 L314.1,346.3 L315.5,346.6 L320.7,346.4 L320.9,346.3 L322.3,346.0 L322.9,346.3 L324.0,346.2 L325.9,346.3 L326.2,346.1 L326.4,346.4 L332.7,346.2 L333.6,346.6 L334.9,346.4 L339.6,346.1 L346.2,346.3 L347.9,346.1 L349.0,346.2 L351.1,346.0 L353.1,346.0 L353.3,345.9 L355.3,345.9 L362.7,346.1 L363.5,346.1 L367.3,346.0 L375.0,346.1 L378.1,345.9 L386.3,345.9 L386.8,345.9 L416.2,345.7 L418.4,345.9 L418.7,345.7 L419.8,345.8 L426.7,345.7 L432.2,345.6 L440.7,345.7 L447.3,345.5 L448.9,345.5 L449.2,345.4 L458.0,345.4 L458.8,345.9 L488.2,345.7 L488.4,345.5 L492.0,345.6 L493.1,345.5 L495.6,345.5 L500.0,345.6 L500.3,345.5 L504.4,345.8 L506.0,345.7 L506.3,345.5 L514.0,345.5 L519.5,345.7 L520.0,345.5 L525.2,345.4 L526.3,345.8 L526.6,345.5 L528.8,345.5 L529.1,345.6 L531.0,345.4 L531.3,345.9 L531.6,345.5 L532.7,346.0 L533.5,345.9 L537.6,345.6 L539.5,345.7 L541.4,345.5 L543.4,345.4 L543.9,345.6 L545.3,345.3 L546.1,345.5 L548.3,345.5 L550.5,345.3 L559.0,345.3 L559.3,345.4 L564.5,345.3 L564.8,345.5 L566.2,345.3 L567.0,345.6 L567.8,345.5 L576.0,345.8 L578.2,345.8 L578.5,345.9 L581.5,345.8 L587.0,345.9 L595.8,345.8 L596.9,345.9 L597.5,345.6 L597.7,345.8 L600.5,345.8 L604.3,346.0 L604.6,345.9 L605.4,345.6 L606.8,345.5 L608.2,345.9 L608.7,345.8 L615.3,346.1 L615.6,346.1 L617.2,345.8 L618.9,346.0 L621.1,345.8 L626.0,346.0 L627.9,345.2 L628.5,345.2 L628.8,345.6 L630.7,345.6 L631.5,345.2 L636.2,345.6 L636.4,345.2 L638.9,345.7 L641.7,345.3 L645.2,345.3 L645.5,345.1 L650.7,345.4 L651.6,345.1 L652.1,345.1 L655.9,345.3 L658.1,345.4 L660.9,345.6 L661.2,345.8 L663.6,345.4 L663.9,345.4" fill="none" stroke="var(--fig-slate)" stroke-width="1.3" opacity="0.85"/>
  <path d="M102.1,355.9 L102.6,387.3 L104.0,340.9 L107.3,342.3 L110.1,347.7 L113.6,342.3 L120.5,349.1 L121.0,350.5 L123.0,342.3 L135.0,342.3 L136.4,347.7 L149.6,347.7 L151.0,340.9 L152.9,347.7 L154.5,343.6 L157.6,349.1 L159.2,342.3 L166.1,346.4 L166.9,343.6 L173.8,353.2 L174.0,340.9 L176.0,347.7 L178.4,342.3 L180.9,343.6 L183.6,346.4 L185.3,343.6 L187.8,346.4 L190.0,346.4 L192.2,342.3 L194.9,345.0 L196.3,353.2 L200.9,350.5 L202.0,345.0 L206.4,345.0 L211.4,350.5 L211.7,342.3 L211.9,350.5 L217.7,343.6 L219.1,349.1 L222.6,347.7 L225.1,343.6 L226.2,346.4 L228.4,342.3 L230.9,343.6 L232.2,346.4 L239.7,347.7 L241.3,342.3 L249.0,343.6 L251.7,349.1 L254.5,345.0 L259.4,342.3 L262.2,342.3 L264.9,347.7 L269.3,349.1 L271.2,342.3 L273.4,346.4 L274.8,343.6 L278.4,343.6 L280.0,347.7 L283.0,347.7 L285.8,343.6 L291.6,350.5 L293.2,342.3 L293.8,342.3 L295.1,346.4 L298.4,343.6 L303.4,346.4 L304.5,343.6 L308.0,349.1 L311.3,347.7 L312.7,342.3 L313.3,343.6 L314.4,349.1 L318.5,343.6 L321.5,351.8 L323.7,343.6 L327.0,347.7 L328.6,342.3 L333.0,346.4 L334.1,349.1 L335.8,342.3 L339.9,346.4 L341.5,342.3 L343.2,342.3 L348.1,345.0 L351.7,342.3 L353.6,349.1 L354.4,349.1 L355.8,339.5 L362.7,342.3 L363.5,346.4 L367.3,342.3 L374.2,346.4 L374.5,345.0 L375.9,342.3 L381.6,342.3 L386.8,346.4 L388.8,342.3 L390.1,346.4 L393.2,346.4 L393.7,342.3 L397.3,342.3 L399.2,345.0 L404.7,342.3 L407.7,345.0 L409.9,342.3 L410.5,345.0 L414.3,346.4 L415.7,342.3 L420.6,342.3 L422.3,347.7 L427.8,350.5 L428.9,339.5 L429.1,347.7 L430.8,340.9 L435.4,340.9 L441.2,347.7 L443.4,340.9 L444.0,345.0 L447.5,345.0 L449.2,339.5 L453.6,340.9 L457.4,345.0 L458.8,340.9 L459.3,350.5 L463.2,343.6 L465.4,340.9 L470.3,345.0 L472.5,340.9 L473.9,342.3 L474.2,345.0 L481.3,340.9 L483.5,346.4 L484.9,342.3 L485.4,346.4 L489.8,346.4 L491.5,340.9 L495.9,343.6 L496.7,346.4 L501.9,340.9 L503.3,346.4 L507.1,345.0 L510.7,340.9 L515.1,346.4 L516.2,339.5 L516.7,340.9 L517.3,347.7 L524.7,340.9 L525.5,346.4 L527.4,347.7 L528.5,342.3 L531.0,340.9 L532.4,353.2 L535.7,342.3 L536.5,345.0 L545.0,351.8 L545.6,339.5 L546.7,340.9 L551.1,354.5 L551.3,334.1 L551.6,350.5 L556.5,339.5 L556.8,345.0 L562.0,340.9 L565.1,346.4 L569.7,340.9 L571.9,346.4 L573.6,342.3 L576.9,349.1 L578.5,350.5 L580.4,342.3 L585.4,349.1 L586.5,343.6 L589.8,347.7 L590.0,343.6 L595.0,342.3 L596.9,347.7 L599.7,343.6 L601.0,347.7 L604.3,345.0 L606.0,342.3 L610.1,343.6 L613.7,351.8 L614.8,349.1 L617.2,342.3 L619.4,347.7 L620.5,342.3 L628.5,358.6 L628.8,332.7 L632.1,347.7 L634.0,340.9 L639.2,349.1 L639.7,335.5 L642.2,340.9 L645.8,349.1 L649.4,340.9 L652.4,349.1 L654.0,340.9 L656.5,345.0 L660.9,350.5 L661.2,340.9 L663.9,347.7" fill="none" stroke="var(--fig-teal)" stroke-width="1.25" opacity="0.9"/>
  <rect x="74" y="412" width="618" height="68" rx="4" fill="var(--fig-surface)" stroke="var(--fig-grid)" stroke-width="1"/>
  <line x1="74" y1="446.0" x2="692" y2="446.0" stroke="var(--fig-grid)" stroke-width="1"/>
  <text x="64" y="449.5" text-anchor="end" font-family="Geist Mono, monospace" font-size="10" font-weight="600" fill="var(--fig-ink-secondary)">Volume</text>
  <path d="M102.1,472.2 L102.1,472.2 L109.0,447.6 L110.6,472.2 L119.4,444.4 L121.0,472.2 L132.6,449.9 L135.3,472.2 L135.9,446.2 L144.4,472.2 L149.0,445.8 L149.9,472.2 L151.0,457.7 L155.1,472.2 L157.3,449.0 L158.9,472.2 L159.5,452.4 L163.9,472.2 L165.0,464.3 L168.3,472.2 L169.1,440.2 L173.2,432.5 L176.5,472.2 L177.3,472.2 L180.4,465.1 L183.1,472.2 L183.4,452.7 L188.3,447.9 L188.6,472.2 L193.5,472.2 L195.7,441.8 L199.0,470.4 L199.6,451.4 L201.8,472.2 L204.5,445.6 L206.2,472.2 L208.1,457.0 L210.8,431.9 L211.4,472.2 L214.7,472.2 L218.0,452.8 L219.6,449.2 L220.4,472.2 L224.0,472.2 L226.5,456.7 L229.2,472.2 L232.0,461.0 L234.4,472.2 L239.1,460.0 L240.5,472.2 L241.3,453.8 L247.1,472.2 L252.0,457.4 L252.8,456.4 L253.1,472.2 L257.0,472.2 L258.1,467.2 L263.3,472.2 L266.3,454.1 L268.8,455.5 L270.7,472.2 L273.4,472.2 L277.6,459.2 L278.1,472.2 L278.9,458.4 L282.5,472.2 L283.9,451.2 L286.1,472.2 L288.3,452.7 L291.0,445.9 L291.6,472.2 L296.5,472.2 L299.2,454.7 L302.5,472.2 L306.9,444.0 L308.0,472.2 L310.8,442.2 L312.4,472.2 L315.5,437.8 L316.5,472.2 L320.4,444.4 L320.9,440.8 L321.5,472.2 L325.3,472.2 L329.2,452.6 L330.3,472.2 L333.6,445.8 L334.4,472.2 L339.6,445.9 L339.9,472.2 L349.5,461.2 L352.0,472.2 L355.0,430.8 L356.4,472.2 L362.7,456.8 L369.3,472.2 L373.7,452.8 L375.6,472.2 L378.1,448.8 L383.0,472.2 L384.6,454.0 L390.4,472.2 L391.8,444.4 L407.2,472.2 L413.2,446.3 L416.0,472.2 L416.2,440.3 L420.6,472.2 L425.0,444.2 L426.9,472.2 L428.0,431.3 L435.7,472.2 L436.8,451.6 L441.5,472.2 L443.7,454.8 L446.7,472.2 L447.3,444.0 L452.2,472.2 L458.8,432.0 L459.9,472.2 L461.8,463.3 L465.1,472.2 L470.0,448.2 L471.4,472.2 L473.9,444.4 L478.0,472.2 L483.2,444.3 L484.6,472.2 L487.1,448.9 L489.8,472.2 L493.1,450.4 L495.3,472.2 L498.3,445.8 L499.2,472.2 L503.0,457.3 L504.9,472.2 L506.3,454.6 L509.3,472.2 L510.7,460.3 L512.9,435.7 L514.8,472.2 L519.7,449.1 L520.6,472.2 L522.2,472.2 L524.4,440.0 L527.4,472.2 L529.1,436.6 L530.7,472.2 L531.3,434.0 L536.8,472.2 L539.8,453.7 L541.7,472.2 L544.7,423.6 L545.0,472.2 L548.3,452.5 L549.7,472.2 L550.5,421.8 L554.9,472.2 L555.7,437.3 L559.6,472.2 L563.7,456.9 L565.1,472.2 L567.0,445.8 L568.6,472.2 L571.6,454.4 L575.8,436.5 L576.9,472.2 L579.1,472.2 L584.3,445.4 L585.4,472.2 L587.8,445.8 L588.7,472.2 L589.5,451.8 L593.3,472.2 L596.4,455.7 L599.4,472.2 L599.9,447.0 L603.8,451.5 L604.0,472.2 L607.1,472.2 L608.2,451.4 L611.2,472.2 L613.4,446.6 L615.3,472.2 L618.3,456.4 L621.9,472.2 L627.9,420.3 L629.3,472.2 L631.5,447.7 L634.5,472.2 L638.9,418.7 L640.3,472.2 L645.2,446.2 L647.2,457.4 L647.4,472.2 L651.0,450.4 L652.7,472.2 L657.6,472.1 L659.5,450.5 L660.3,436.5 L660.9,472.2 L663.9,472.2" fill="none" stroke="var(--fig-slate)" stroke-width="1.3" opacity="0.85"/>
  <path d="M102.1,471.2 L102.4,469.9 L102.6,473.3 L107.3,472.0 L109.2,468.8 L114.7,472.0 L119.7,468.4 L120.5,468.7 L124.1,472.0 L135.6,472.0 L136.1,467.8 L138.9,472.0 L141.6,471.1 L147.1,472.0 L149.3,467.9 L152.3,470.0 L154.8,471.5 L157.6,467.0 L162.0,471.7 L163.6,471.9 L166.1,470.6 L168.8,471.7 L169.4,467.5 L173.2,471.3 L173.5,466.1 L180.4,471.9 L183.6,469.2 L186.7,471.7 L188.6,468.2 L193.0,471.8 L193.5,468.2 L194.9,471.4 L196.0,465.9 L200.4,465.5 L202.6,469.7 L204.8,464.4 L206.4,469.3 L213.0,470.9 L214.7,463.9 L216.0,466.5 L218.0,471.6 L221.8,471.4 L225.4,469.6 L226.8,469.3 L228.7,471.8 L232.2,470.2 L237.5,471.9 L241.6,469.5 L243.8,471.8 L245.7,472.0 L250.9,469.7 L253.1,467.1 L255.9,471.7 L263.8,472.0 L264.9,469.6 L266.0,471.4 L269.6,467.3 L270.4,469.3 L272.1,471.7 L277.6,471.8 L279.2,469.8 L281.9,471.3 L284.1,468.5 L287.2,471.5 L288.5,467.5 L291.3,465.3 L294.6,471.5 L295.4,469.4 L297.9,471.7 L301.7,471.8 L302.5,469.7 L307.2,466.1 L310.0,471.5 L312.7,471.3 L315.7,466.2 L320.4,471.4 L320.7,467.8 L321.5,465.9 L325.1,471.3 L329.2,471.6 L329.5,469.3 L333.8,467.1 L337.1,471.9 L338.0,471.9 L339.9,467.7 L343.2,472.0 L349.8,470.2 L352.0,471.7 L353.6,466.4 L355.3,465.2 L359.7,472.0 L361.9,472.0 L363.0,470.1 L369.5,472.0 L371.2,469.3 L377.8,471.9 L378.3,468.9 L382.5,472.0 L384.9,469.7 L388.8,471.9 L392.1,467.9 L398.7,472.0 L399.2,470.0 L401.9,472.0 L407.7,470.6 L410.2,472.0 L413.5,468.6 L415.4,471.6 L416.5,466.2 L422.3,470.0 L425.0,471.9 L426.7,471.2 L428.3,463.1 L431.9,471.9 L437.1,469.2 L439.0,471.9 L441.2,468.4 L444.0,469.2 L447.0,471.8 L447.5,467.5 L452.7,471.9 L456.3,472.0 L457.1,468.4 L459.3,466.5 L462.6,471.6 L463.7,470.6 L467.6,471.9 L470.3,468.4 L473.1,471.9 L474.2,467.9 L478.6,471.6 L482.4,471.9 L483.5,466.5 L487.3,468.4 L488.4,471.3 L491.7,471.8 L493.4,468.5 L495.6,471.1 L498.6,466.4 L501.9,471.4 L504.6,468.4 L506.6,469.2 L510.4,471.5 L510.7,471.7 L513.7,463.8 L516.5,471.7 L517.8,466.9 L522.5,471.5 L524.7,466.4 L528.5,471.1 L529.4,466.0 L533.2,462.1 L535.7,471.8 L535.9,471.8 L540.1,469.3 L541.4,471.0 L545.0,462.3 L550.5,471.4 L551.1,463.6 L551.6,463.3 L554.3,471.9 L556.8,469.4 L561.8,471.8 L562.6,471.9 L566.4,468.2 L567.3,466.7 L570.5,471.9 L573.8,471.2 L576.9,464.6 L578.2,463.7 L581.0,471.8 L584.6,467.2 L586.5,471.1 L589.8,468.5 L594.4,471.5 L595.3,471.8 L598.3,469.0 L599.9,471.1 L600.2,467.4 L606.2,471.5 L608.4,468.8 L610.1,471.4 L613.7,464.4 L614.8,466.1 L617.2,471.7 L619.4,469.4 L622.2,472.0 L625.7,471.9 L628.5,462.4 L632.3,465.4 L635.1,471.5 L635.9,471.9 L639.2,465.6 L644.7,472.0 L645.8,467.4 L650.2,471.7 L652.4,466.8 L655.4,471.9 L656.2,469.2 L659.5,471.4 L660.9,464.7 L663.9,466.6" fill="none" stroke="var(--fig-coral)" stroke-width="1.25" opacity="0.9"/>
  <text x="383" y="502" text-anchor="middle" font-size="10" fill="var(--fig-ink-muted)">Test window step (0 → 2,048 minute bars, z-scored)</text>
</svg>


---

## 8. Next Steps

To push forecasting further:

* **Feature engineering**: technical indicators, regime‐change flags
* **Hybrid models**: combine Mamba SSM with sparse attention
* **Zero-shot forecasting**: explore Mamba4Cast’s synthetic training paradigm ([arXiv][3])
* **Hyperparameter sweeps**: integrate Lightning’s tuner for optimal d_state, layers, etc.
* **Theoretical analysis**: leverage Lyapunov stability for robust mixed-precision training ([arXiv][7])

By uniting Mamba’s linear scaling with domain-aware preprocessing, you can tackle million-step horizons in finance and beyond. Happy modeling! 🚀

[1]: https://medium.com/pythons-gurus/exploring-state-space-models-for-time-series-forecasting-f33b576ce6d7 "Exploring State-Space Models for Time Series Forecasting - Medium"
[2]: https://mfe.baruch.cuny.edu/wp-content/uploads/2014/12/TS_Lecture5_2019.pdf "[PDF] Time Series Analysis - 5. State space models and Kalman filtering"
[3]: https://arxiv.org/pdf/2410.09385 "[PDF] Efficient Zero-Shot Time Series Forecasting with State Space Models"
[4]: https://arxiv.org/abs/2312.00752 "Mamba: Linear-Time Sequence Modeling with Selective State Spaces"
[5]: https://thegradient.pub/mamba-explained/ "Mamba Explained - The Gradient"
[6]: https://goombalab.github.io/blog/2024/mamba2-part1-model/ "State Space Duality (Mamba-2) Part I - The Model | Goomba Lab"
[7]: https://arxiv.org/pdf/2406.00209 "[PDF] Mamba State-Space Models Are Lyapunov-Stable Learners - arXiv"
[8]: https://huggingface.co/docs/transformers/en/model_doc/mamba "Mamba - Hugging Face"
[9]: https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-mamba-and-state "A Visual Guide to Mamba and State Space Models"
[10]: https://github.com/gabenavarro/MLContainerLab "MLContainer Lab"
