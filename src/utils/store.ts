import { StoreDeliverySettings, StoreOrder, StoreOrderStatus } from '../types';
import { formatIqd, normalizeIraqWhatsApp } from './subscription';
import nutritionCoverImg from '../assets/images/course_nutrition_cover_1796072994282.jpg';
import sewingCoverImg from '../assets/images/course_sewing_cover_1796072995692.jpg';
import eleganceCoverImg from '../assets/images/course_elegance_cover_1796072997078.jpg';
import childcareCoverImg from '../assets/images/course_childcare_cover_1796072997257.jpg';

export const IRAQ_GOVERNORATES: readonly string[] = [
  'بغداد',
  'ديالى',
  'البصرة',
  'نينوى',
  'النجف',
  'كربلاء',
  'بابل',
  'الأنبار',
  'ذي قار',
  'واسط',
  'ميسان',
  'الديوانية',
  'المثنى',
  'كركوك',
  'صلاح الدين',
  'أربيل',
  'السليمانية',
  'دهوك',
] as const;

export const STORE_COVER_PRESETS: { label: string; url: string }[] = [
  {
    label: 'غلاف تلقائي فاخر بهوية المنصة (أخضر بترولي وذهبي)',
    url: 'auto',
  },
  {
    label: 'غلاف ملازم ومرشحات مادة التغذية',
    url: nutritionCoverImg,
  },
  {
    label: 'غلاف ملازم ومرشحات مادة الخياطة',
    url: sewingCoverImg,
  },
  {
    label: 'غلاف ملازم ومرشحات مادة الأناقة',
    url: eleganceCoverImg,
  },
  {
    label: 'غلاف ملازم ومرشحات مادة تربية الطفل',
    url: childcareCoverImg,
  },
];

export function getDeliveryFeeForGovernorate(
  governorate: string,
  settings: StoreDeliverySettings
): number {
  if (governorate.trim() === 'بغداد') {
    return Math.max(0, settings.baghdadFeeIqd);
  }
  return Math.max(0, settings.provincesFeeIqd);
}

export function buildStoreOrderReceiptText(order: StoreOrder): string {
  const subtotal = order.unitPriceIqd * order.quantity;
  return [
    'السلام عليكم أستاذة أنسام، أرغب بتأكيد طلب ملزمة/مرشحة ورقية من المنصة:',
    '——————————————',
    `رقم الوصل: ${order.receiptNumber}`,
    `اسم الطالبة/الطالب: ${order.studentName}`,
    `رقم الهاتف: ${order.phone}`,
    `المحافظة: ${order.governorate}`,
    `العنوان ونقطة الدلالة: ${order.address}`,
    '——————————————',
    `القسم والمادة: ${order.trackLabel} — ${order.subStage}`,
    `المادة المطلوبة: ${order.subject}`,
    `الملزمة / المرشحة: ${order.itemTitle}`,
    `الكمية: ${order.quantity}`,
    '——————————————',
    `سعر النسخة: ${formatIqd(order.unitPriceIqd)}`,
    ...(order.quantity > 1 ? [`إجمالي النسخ (${order.quantity}): ${formatIqd(subtotal)}`] : []),
    `أجور التوصيل (${order.governorate}): ${formatIqd(order.deliveryFeeIqd)}`,
    `المبلغ الإجمالي الكلي: ${formatIqd(order.totalIqd)}`,
    '——————————————',
    'يرجى تأكيد الطلب وتثبيت موعد التوصيل، وشكراً جزيلاً.',
  ].join('\n');
}

export function buildWhatsAppStoreOrderUrl(
  teacherWhatsappNumber: string,
  order: StoreOrder
): string {
  const intl = normalizeIraqWhatsApp(teacherWhatsappNumber);
  const message = buildStoreOrderReceiptText(order);
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppStudentFollowUpUrl(order: StoreOrder): string {
  const intl = normalizeIraqWhatsApp(order.phone);
  const statusLabel = getOrderStatusMeta(order.status).label;
  const msg = [
    `مرحباً ${order.studentName}، معك منصة الأستاذة أنسام الشريفي بخصوص طلبك رقم (${order.receiptNumber}):`,
    `الملزمة: ${order.itemTitle}`,
    `الحالة الحالية للطلب: ${statusLabel}`,
    `المبلغ الكلي: ${formatIqd(order.totalIqd)} (شامل التوصيل إلى ${order.governorate}).`,
  ].join('\n');
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;
}

export function getOrderStatusMeta(status: StoreOrderStatus): {
  label: string;
  textClass: string;
  bgClass: string;
} {
  switch (status) {
    case 'preparing':
      return {
        label: 'قيد التجهيز',
        textClass: 'text-amber-200',
        bgClass: 'bg-amber-500/15 border-amber-400/35',
      };
    case 'shipped':
      return {
        label: 'تم الشحن',
        textClass: 'text-sky-200',
        bgClass: 'bg-sky-500/15 border-sky-400/35',
      };
    case 'delivered':
      return {
        label: 'تم التسليم',
        textClass: 'text-emerald-200',
        bgClass: 'bg-emerald-500/15 border-emerald-400/35',
      };
  }
}
