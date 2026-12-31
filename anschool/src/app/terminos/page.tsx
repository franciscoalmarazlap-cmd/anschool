'use client';

import DocumentoLegal, { type SeccionLegal } from '@/components/DocumentoLegal';

const ES: SeccionLegal[] = [
  {
    titulo: '1. Quiénes somos y aceptación',
    parrafos: [
      'Anschool es un laboratorio de aprendizaje operado por Francisco Almaraz Ocelo (A.N.A.H.I.). Domicilio: conocido s/n, Barrio Bajo, Santa María Mazatla, Municipio de Jilotzingo, Estado de México, C.P. 54570 (cerca del Centro de Fe). Al crear una cuenta o usar el servicio aceptas estos Términos y el Aviso de Privacidad. Contacto: anahi.conecta.tecnologia@gmail.com · +52 720 437 9680 · https://anahi-green.vercel.app'
    ]
  },
  {
    titulo: '2. Uso del servicio',
    items: [
      'Anschool ofrece un tutor con inteligencia artificial, prácticas, juegos y seguimiento con fines educativos.',
      'Puedes usar muchas funciones como invitado; algunas (ligas, vinculación, sincronización) requieren cuenta.',
      'La edad mínima es de 13 años. Si eres menor de edad puedes usar el laboratorio; te recomendamos hacerlo con el acompañamiento de tu madre, padre o tutor.'
    ]
  },
  {
    titulo: '3. Tu cuenta',
    items: [
      'Debes dar datos verdaderos y mantener tu contraseña en secreto.',
      'Eres responsable de la actividad realizada con tu cuenta.',
      'Puedes eliminar tu cuenta desde Perfil; esto borra tus datos de cuenta conforme al Aviso de Privacidad.'
    ]
  },
  {
    titulo: '4. Conducta',
    items: [
      'No uses el servicio para acosar, hacer trampa en competencias, vulnerar la seguridad o enviar contenido ilícito.',
      'No intentes acceder a cuentas o datos de otras personas ni sobrecargar el servicio.',
      'Podemos limitar o suspender cuentas que incumplan estas reglas.'
    ]
  },
  {
    titulo: '5. Inteligencia artificial',
    parrafos: [
      'Las respuestas del tutor son generadas por IA y pueden contener errores; verifica la información importante con tu docente. Tus consultas se envían a proveedores de IA para generarlas. Si usas tu propia API Key, eres responsable de su costo y de los términos de ese proveedor.'
    ]
  },
  {
    titulo: '6. Almaraz Academy, premios y calificaciones',
    parrafos: [
      'Si vinculas tu cuenta, compartimos con Almaraz Academy el estado y calificación de tus prácticas y los premios semanales. Los premios, cupones y reglas de competencia se rigen por las bases que A.N.A.H.I. publique y pueden cambiar con aviso.'
    ]
  },
  {
    titulo: '7. Propiedad intelectual',
    parrafos: [
      'El software, diseño y contenidos de Anschool pertenecen a A.N.A.H.I. o a sus licenciantes. Conservas los derechos sobre el contenido que creas y nos otorgas una licencia limitada para procesarlo y mostrarlo con el fin de prestarte el servicio.'
    ]
  },
  {
    titulo: '8. Limitación de responsabilidad',
    parrafos: [
      'El servicio se ofrece “tal cual”, sin garantía de disponibilidad continua. En la medida permitida por la ley, A.N.A.H.I. no responde por daños indirectos derivados del uso del servicio o de errores de la IA.'
    ]
  },
  {
    titulo: '9. Cambios y ley aplicable',
    parrafos: [
      'Podemos actualizar estos Términos y lo publicaremos aquí. Se rigen por las leyes de México; para su interpretación las partes se someten a los tribunales competentes de México. Última actualización: 30 de diciembre de 2026.'
    ]
  }
];

const EN: SeccionLegal[] = [
  {
    titulo: '1. Who we are and acceptance',
    parrafos: [
      'Anschool is a learning lab operated by Francisco Almaraz Ocelo (A.N.A.H.I.). Address: Domicilio conocido s/n, Barrio Bajo, Santa María Mazatla, Municipio de Jilotzingo, Estado de México, C.P. 54570 (cerca del Centro de Fe). By creating an account or using the service you accept these Terms and the Privacy Notice. Contact: anahi.conecta.tecnologia@gmail.com · +52 720 437 9680 · https://anahi-green.vercel.app'
    ]
  },
  {
    titulo: '2. Use of the service',
    items: [
      'Anschool offers an AI tutor, practices, games and tracking for educational purposes.',
      'You can use many features as a guest; some (leagues, linking, sync) require an account.',
      'If you are a minor you may use the lab; we recommend doing so with the support of a parent or guardian.'
    ]
  },
  {
    titulo: '3. Your account',
    items: [
      'You must provide truthful data and keep your password secret.',
      'You are responsible for activity carried out with your account.',
      'You can delete your account from Profile; this removes your account data as described in the Privacy Notice.'
    ]
  },
  {
    titulo: '4. Conduct',
    items: [
      'Do not use the service to harass, cheat in competitions, breach security or send unlawful content.',
      'Do not try to access other people’s accounts or data, or overload the service.',
      'We may limit or suspend accounts that break these rules.'
    ]
  },
  {
    titulo: '5. Artificial intelligence',
    parrafos: [
      'Tutor answers are AI-generated and may contain mistakes; verify important information with your teacher. Your queries are sent to AI providers to generate them. If you use your own API Key, you are responsible for its cost and for that provider’s terms.'
    ]
  },
  {
    titulo: '6. Almaraz Academy, rewards and grades',
    parrafos: [
      'If you link your account, we share with Almaraz Academy the status and grade of your practices and weekly rewards. Rewards, coupons and competition rules follow the terms A.N.A.H.I. publishes and may change with notice.'
    ]
  },
  {
    titulo: '7. Intellectual property',
    parrafos: [
      'Anschool’s software, design and content belong to A.N.A.H.I. or its licensors. You keep the rights to content you create and grant us a limited license to process and display it to provide the service.'
    ]
  },
  {
    titulo: '8. Limitation of liability',
    parrafos: [
      'The service is provided “as is” with no guarantee of continuous availability. To the extent permitted by law, A.N.A.H.I. is not liable for indirect damages arising from use of the service or AI errors.'
    ]
  },
  {
    titulo: '9. Changes and governing law',
    parrafos: [
      'We may update these Terms and will post them here. They are governed by the laws of Mexico; for their interpretation the parties submit to the competent courts of Mexico. Last updated: December 30, 2026.'
    ]
  }
];

export default function TerminosPage() {
  return (
    <DocumentoLegal
      titulo={{ es: 'Términos y Condiciones', en: 'Terms and Conditions' }}
      secciones={{ es: ES, en: EN }}
      otro={{ href: '/privacidad', es: 'Ver Aviso de Privacidad', en: 'View Privacy Notice' }}
    />
  );
}
