import type { Objective } from './types.js';

/** Fixed project details shown on the Project tab. Edit here, commit and push to change them. */
export const PROJECT = {
  title:
    'An Edge-Optimized Deep Learning Framework for Automated Triage, Severity Grading, and Knowledge-Driven Clinical Decision Support for Diabetic Retinopathy Using Retinal Fundus Images in Resource-Constrained Rural Clinics',
  details: [
    ['Student', 'Gavin Kahanda'],
    ['Registration number', 'LS02-231040 (UGC0223040)'],
    ['Programme', 'BSc (Hons) Software Engineering, final year'],
    ['Institute', 'Lanka Nippon BizTech Institute, Department of Computing'],
    ['Module', 'PRO430130'],
    ['Supervisor', 'Ms. Maheshika Dayananda'],
  ] as [string, string][],
  aim:
    'Build and evaluate an offline, phone-ready system that checks retinal photo quality, grades diabetic retinopathy (DR) on the five-level ICDR scale, shows healthcare workers the lesions behind each grade, and gives guideline-based advisory triage advice, for rural clinics with few eye specialists.',
  objectives: [
    {
      tag: 'Obj 1 Grading' as Objective,
      title: 'Severity grading',
      text: 'Fine-tune a pretrained EfficientNet-B0 to grade DR (0 to 4) and compare it with ResNet50 and MobileNetV2. Target: quadratic weighted kappa (QWK) of at least 0.85, with external testing on IDRiD.',
    },
    {
      tag: 'Obj 2 Quality check' as Objective,
      title: 'Image quality check',
      text: 'Use an existing pretrained MobileNetV2 to flag unusable or ungradable photos so the clinic can retake them before grading.',
    },
    {
      tag: 'Obj 3 Edge' as Objective,
      title: 'Edge optimisation (own model)',
      text: 'Design a compact student network by knowledge distillation from the grader, apply INT8 quantisation and export to ONNX. Target: about 2 seconds per image on a phone or tablet, fully offline.',
    },
    {
      tag: 'Obj 4 Explainability' as Objective,
      title: 'Lesion-based explainability (own model, main emphasis)',
      text: 'Train a lightweight U-Net-style lesion segmentation network and compare its explanations with Grad-CAM and Grad-CAM++ using deletion/insertion faithfulness, pointing game, Dice/IoU and a small reader study.',
    },
    {
      tag: 'Obj 5 Knowledge graph' as Objective,
      title: 'Knowledge-driven decision support (own build)',
      text: 'Build a rule-based Neo4j knowledge graph from ICDR and ADA guidance that maps grade, image quality and lesions to advisory triage advice, and cross-checks the grade against the lesion evidence. Exported as an offline snapshot.',
    },
  ],
  data: [
    ['APTOS 2019', '3,662 graded fundus images (Aravind Eye Hospital, India). Training, validation and internal test of the grader.'],
    ['IDRiD', '516 graded images, 81 with pixel-level lesion masks. External validation and lesion training.'],
    ['FGADR', '1,842 images with pixel-level lesion annotations (access terms may apply). Lesion model training.'],
    ['Local images (optional)', 'De-identified images from the National Eye Hospital, Colombo and Vision Care, used only as an external test set, and only after ethics approval and a data-sharing agreement.'],
  ] as [string, string][],
  evaluation: [
    'Primary metric: QWK (target at least 0.85). Also accuracy, sensitivity and specificity for referable DR, and per-class results.',
    'Stratified 80/20 split plus 5-fold cross-validation; external test on IDRiD; report any drop honestly.',
    'Edge: latency (about 2 s per image), model size and accuracy loss against the teacher.',
    'Explainability: deletion/insertion faithfulness, lesion-removal test, pointing game, Dice and IoU, and a reader study with 5 to 10 adult healthcare workers (counterbalanced).',
  ],
  stack: ['PyTorch', 'ONNX Runtime (Android)', 'Neo4j', 'React and FastAPI prototype', 'Kaggle and Colab GPUs for training'],
  ethics:
    'Ethical clearance form prepared; approval is pending. The reader study and any local images start only after approval. No patient is contacted, and the system is advisory only, not a medical device.',
  milestones: [
    ['Interim presentation', 'Early March 2027 (before 10 March), with about 60% of the work done (the university requires 50%)'],
    ['Thesis writing and final presentation', 'The last two months of the 11-month timeline'],
  ] as [string, string][],
};
