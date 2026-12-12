import type { Objective, Settings, Task } from './types.js';

export const SEED_SETTINGS: Settings = {
  projectStart: '2026-12-12',
  interimDate: '2027-03-09',
  targetPercent: 60,
};

const rows: [Objective, string, string, number][] = [
  ['Setup', 'Create Kaggle (phone-verified) and Colab accounts, test GPU', '2026-12-14', 2],
  ['Setup', 'Create GitHub repo and folder structure', '2026-12-14', 1],
  ['Setup', 'Download APTOS 2019, register for IDRiD, request FGADR', '2026-12-18', 3],
  ['Setup', 'EDA notebook: class counts, image samples, fixed stratified split', '2026-12-22', 6],
  ['Ethics', 'Send plan to supervisor and confirm ethics form status', '2026-12-14', 1],
  ['Obj 1 Grading', 'Preprocessing pipeline (resize, CLAHE, augmentation)', '2026-12-28', 6],
  ['Obj 1 Grading', 'EfficientNet-B0 baseline training and tuning', '2027-01-08', 12],
  ['Obj 1 Grading', 'ResNet50 and MobileNetV2 baselines', '2027-01-15', 8],
  ['Obj 1 Grading', '5-fold CV, QWK, per-class results', '2027-01-20', 6],
  ['Obj 1 Grading', 'External test on IDRiD, report the drop', '2027-01-22', 4],
  ['Obj 2 Quality check', 'Pretrained MobileNetV2 quality check, flag unusable images', '2027-01-22', 10],
  ['Obj 4 Explainability', 'Prepare IDRiD/FGADR lesion masks and patch dataset', '2027-01-29', 8],
  ['Obj 4 Explainability', 'Train lightweight lesion U-Net (Dice loss)', '2027-02-05', 14],
  ['Obj 4 Explainability', 'Grad-CAM and Grad-CAM++ baselines', '2027-02-05', 5],
  ['Obj 4 Explainability', 'First comparison: deletion/insertion, Dice/IoU', '2027-02-26', 8],
  ['Obj 3 Edge', 'Design student network, distil from EfficientNet-B0', '2027-02-12', 12],
  ['Obj 3 Edge', 'Export ONNX, first run on Android phone', '2027-02-19', 8],
  ['Obj 5 Knowledge graph', 'Write grade/lesion/advice rules from ICDR and ADA', '2027-02-12', 6],
  ['Obj 5 Knowledge graph', 'Small Neo4j graph with grade-to-lesion cross-check', '2027-02-19', 8],
  ['Writing', 'Draft thesis chapters 1 and 2 from the proposal', '2027-02-26', 8],
  ['Presentation', 'Slides, short demo, rehearse with supervisor', '2027-03-08', 10],
];

export const SEED_TASKS: Task[] = rows.map(([objective, title, due, estHours], i) => ({
  id: `t${String(i + 1).padStart(2, '0')}`,
  title,
  objective,
  status: 'todo',
  due,
  estHours,
  spentHours: 0,
  notes: '',
  updatedAt: '2026-12-12T00:00:00.000Z',
}));
