'use client';

import DocumentoLegal, { type SeccionLegal } from '@/components/DocumentoLegal';

const ES: SeccionLegal[] = [
  {
    titulo: '1. Responsable del tratamiento',
    parrafos: [
      'Francisco Almaraz Ocelo (A.N.A.H.I.), con domicilio conocido s/n, Barrio Bajo, Santa María Mazatla, Municipio de Jilotzingo, Estado de México, C.P. 54570 (cerca del Centro de Fe) (tel. +52 720 437 9680, https://anahi-green.vercel.app) es responsable del tratamiento de tus datos personales conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP), su Reglamento y los lineamientos aplicables.',
      'Contacto para asuntos de privacidad: anahi.conecta.tecnologia@gmail.com.'
    ]
  },
  {
    titulo: '2. Datos personales que recabamos',
    items: [
      'Datos de identificación y cuenta: nombre completo, correo electrónico, idioma preferido y contraseña (almacenada de forma cifrada por el proveedor de autenticación).',
      'Dato de mayoría de edad (sí/no) y aceptación de Términos y Aviso de Privacidad.',
      'Datos de uso educativo: nivel, avatar, progreso, XP, rachas, respuestas, prácticas, entregas, puntuaciones y partidas de juegos.',
      'Identificador de alumno de Almaraz Academy (An_XXXXX), curso y generación, cuando vinculas tu cuenta.',
      'Contenido que escribes o subes al tutor (mensajes, fotos de ejercicios, audio) para obtener ayuda.',
      'Datos técnicos mínimos: dirección IP para seguridad y límites de uso, y almacenamiento local en tu navegador.',
      'No solicitamos datos personales sensibles. Te pedimos no incluirlos en tus mensajes al tutor.'
    ]
  },
  {
    titulo: '3. Finalidades',
    parrafos: ['Finalidades primarias (necesarias para el servicio):'],
    items: [
      'Crear y administrar tu cuenta y autenticarte.',
      'Prestar el laboratorio de aprendizaje: tutor, prácticas, juegos, ligas y seguimiento de progreso.',
      'Vincular tu avance con Almaraz Academy cuando así lo solicites o lo indique el enlace seguro que recibes.',
      'Seguridad, prevención de abuso y cumplimiento de obligaciones legales.'
    ]
  },
  {
    titulo: '4. Finalidades secundarias',
    parrafos: [
      'Mejorar la plataforma con estadísticas agregadas y enviarte avisos del servicio. Puedes oponerte a las finalidades secundarias escribiendo a anahi.conecta.tecnologia@gmail.com; esto no afecta el servicio.'
    ]
  },
  {
    titulo: '5. Transferencias y encargados',
    items: [
      'Almaraz Academy: compartimos el estado y la calificación de tus prácticas, premios semanales y datos de vinculación, únicamente si vinculaste tu cuenta.',
      'Proveedores de inteligencia artificial (por ejemplo Google Gemini, Groq, OpenRouter, NVIDIA NIM u otros que se habiliten): reciben el contenido de tus consultas al tutor para generar respuestas. Si configuras tu propia API Key, tus consultas se envían a ese proveedor bajo tus propios términos con él.',
      'Proveedores de infraestructura y base de datos (alojamiento, autenticación y almacenamiento) que actúan como encargados.',
      'No vendemos tus datos personales. Fuera de lo anterior, solo los transferiremos cuando la ley lo exija o con tu consentimiento.'
    ]
  },
  {
    titulo: '6. Derechos ARCO y revocación',
    parrafos: [
      'Tienes derecho a Acceder, Rectificar, Cancelar u Oponerte al tratamiento de tus datos (derechos ARCO), así como a revocar tu consentimiento y limitar el uso o divulgación de tus datos.',
      'Para ejercerlos envía tu solicitud a anahi.conecta.tecnologia@gmail.com indicando tu nombre, correo de la cuenta, el derecho que deseas ejercer y una descripción clara de tu petición. Responderemos en los plazos que marca la ley.',
      'Puedes eliminar tu cuenta en cualquier momento desde Perfil → Eliminar cuenta.'
    ]
  },
  {
    titulo: '7. Menores de edad',
    parrafos: [
      'Preguntamos si eres mayor de edad. Si eres menor, puedes seguir usando el laboratorio; conservamos ese dato para cuidar tu experiencia. Recomendamos el acompañamiento de madre, padre o tutor, quienes pueden ejercer los derechos ARCO en tu nombre escribiendo a anahi.conecta.tecnologia@gmail.com.'
    ]
  },
  {
    titulo: '8. Conservación y seguridad',
    parrafos: [
      'Conservamos tus datos mientras tengas cuenta y el tiempo necesario para cumplir obligaciones legales. Aplicamos medidas administrativas, técnicas y físicas razonables, incluidas políticas de acceso por usuario y cifrado en tránsito. Tus API Keys nunca se muestran a otros usuarios.'
    ]
  },
  {
    titulo: '9. Cookies y almacenamiento local',
    parrafos: [
      'Usamos almacenamiento local del navegador para tu sesión, preferencias, progreso sin conexión y configuración del tutor. Puedes borrarlo desde tu navegador.'
    ]
  },
  {
    titulo: '10. Cambios al aviso',
    parrafos: ['Publicaremos cualquier cambio en esta página. Última actualización: 30 de diciembre de 2026.']
  }
];

const EN: SeccionLegal[] = [
  {
    titulo: '1. Data controller',
    parrafos: [
      'Francisco Almaraz Ocelo (A.N.A.H.I.), located at Domicilio conocido s/n, Barrio Bajo, Santa María Mazatla, Municipio de Jilotzingo, Estado de México, C.P. 54570 (cerca del Centro de Fe) (phone +52 720 437 9680, https://anahi-green.vercel.app) is the controller of your personal data under Mexico’s Federal Law on Protection of Personal Data Held by Private Parties (LFPDPPP), its Regulations and applicable guidelines.',
      'Privacy contact: anahi.conecta.tecnologia@gmail.com.'
    ]
  },
  {
    titulo: '2. Personal data we collect',
    items: [
      'Identity and account data: full name, email, preferred language and password (stored encrypted by the authentication provider).',
      'Legal-age answer (yes/no) and acceptance of the Terms and Privacy Notice.',
      'Learning data: level, avatar, progress, XP, streaks, answers, practices, submissions, scores and game sessions.',
      'Almaraz Academy student ID (An_XXXXX), course and cohort, when you link your account.',
      'Content you type or upload to the tutor (messages, exercise photos, audio) to get help.',
      'Minimal technical data: IP address for security and rate limits, and local storage in your browser.',
      'We do not ask for sensitive personal data. Please do not include it in your messages to the tutor.'
    ]
  },
  {
    titulo: '3. Purposes',
    parrafos: ['Primary purposes (necessary for the service):'],
    items: [
      'Create and manage your account and authenticate you.',
      'Provide the learning lab: tutor, practices, games, leagues and progress tracking.',
      'Link your progress with Almaraz Academy when you request it or when the secure link you receive indicates it.',
      'Security, abuse prevention and legal compliance.'
    ]
  },
  {
    titulo: '4. Secondary purposes',
    parrafos: [
      'Improving the platform with aggregated statistics and sending service notices. You may object to secondary purposes by writing to anahi.conecta.tecnologia@gmail.com; this does not affect the service.'
    ]
  },
  {
    titulo: '5. Transfers and processors',
    items: [
      'Almaraz Academy: we share the status and grade of your practices, weekly rewards and linking data, only if you linked your account.',
      'Artificial intelligence providers (for example Google Gemini, Groq, OpenRouter, NVIDIA NIM or others that may be enabled): they receive the content of your tutor queries to generate answers. If you set your own API Key, your queries go to that provider under your own terms with them.',
      'Infrastructure and database providers (hosting, authentication and storage) acting as processors.',
      'We do not sell your personal data. Otherwise we only transfer it when the law requires or with your consent.'
    ]
  },
  {
    titulo: '6. ARCO rights and withdrawal of consent',
    parrafos: [
      'You have the right to Access, Rectify, Cancel or Oppose the processing of your data (ARCO rights), and to withdraw consent and limit the use or disclosure of your data.',
      'To exercise them, email anahi.conecta.tecnologia@gmail.com with your name, account email, the right you wish to exercise and a clear description of your request. We will reply within the legal deadlines.',
      'You can delete your account at any time from Profile → Delete account.'
    ]
  },
  {
    titulo: '7. Minors',
    parrafos: [
      'We ask whether you are of legal age. If you are a minor you can keep using the lab; we keep that answer to care for your experience. We recommend the support of a parent or guardian, who may exercise ARCO rights on your behalf by writing to anahi.conecta.tecnologia@gmail.com.'
    ]
  },
  {
    titulo: '8. Retention and security',
    parrafos: [
      'We keep your data while you have an account and as long as needed to meet legal obligations. We apply reasonable administrative, technical and physical measures, including per-user access policies and encryption in transit. Your API Keys are never shown to other users.'
    ]
  },
  {
    titulo: '9. Cookies and local storage',
    parrafos: [
      'We use browser local storage for your session, preferences, offline progress and tutor settings. You can clear it from your browser.'
    ]
  },
  {
    titulo: '10. Changes to this notice',
    parrafos: ['Any change will be posted on this page. Last updated: December 30, 2026.']
  }
];

export default function PrivacidadPage() {
  return (
    <DocumentoLegal
      titulo={{ es: 'Aviso de Privacidad (integral)', en: 'Privacy Notice (full)' }}
      secciones={{ es: ES, en: EN }}
      otro={{ href: '/terminos', es: 'Ver Términos y Condiciones', en: 'View Terms and Conditions' }}
    />
  );
}
