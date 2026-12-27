// Tudo que começa com /api/ vai pro vigia dos gols (pasta servidor).
export const onRequest = ({ request, env }) => env.AVISOS.fetch(request);
