(() => {
  const startUrl = 'https://trp-rp-api.trprpofficial.workers.dev/oauth/start';
  const copy = {
    en: {
      home: 'Home', privacy: 'Privacy Policy', terms: 'Terms of Service',
      eyebrow: 'OFFICIAL ACCOUNT VERIFICATION', title: 'Verify your Roblox account',
      description: 'Sign in to Discord and Roblox. Before linking, check both accounts and confirm your choice.',
      start: 'Start verification', join: 'Join the Discord server',
      requirement: 'You must be a member of the TRP RP Discord server before starting.',
      processLabel: 'VERIFICATION PROCESS', processTitle: 'Three secure steps',
      step1Title: 'Join TRP RP in Discord', step1Text: 'Membership is required so the bot can apply verification roles and link the correct account.',
      step2Title: 'Confirm your Discord identity', step2Text: 'We check your Discord ID and membership in TRP RP.',
      step3Title: 'Authorize through Roblox', step3Text: 'Sign in on Roblox, check both usernames, then choose Link accounts.',
      securityLabel: 'DATA AND SECURITY', securityTitle: 'Only the information required for verification',
      receivedTitle: 'Received', receivedText: 'Account IDs, usernames, avatars for confirmation and the verification result.',
      notReceivedTitle: 'Not received', notReceivedText: 'Passwords, private messages, payment details, or private Roblox data.',
      tokensTitle: 'OAuth tokens', tokensText: 'We request revocation after reading the profiles. Tokens are never stored in the project database.',
      footerText: 'Official Roblox OAuth 2.0 verification for the TRP RP community.'
    },
    ru: {
      home: 'Главная', privacy: 'Политика конфиденциальности', terms: 'Условия использования',
      eyebrow: 'ОФИЦИАЛЬНАЯ ВЕРИФИКАЦИЯ АККАУНТА', title: 'Подтвердите аккаунт Roblox',
      description: 'Войдите в Discord и Roblox. Перед привязкой проверьте оба аккаунта и подтвердите свой выбор.',
      start: 'Начать верификацию', join: 'Присоединиться к Discord',
      requirement: 'Перед началом необходимо состоять на Discord-сервере TRP RP.',
      processLabel: 'ПОРЯДОК ВЕРИФИКАЦИИ', processTitle: 'Три защищённых этапа',
      step1Title: 'Вступите на Discord-сервер TRP RP', step1Text: 'Участие необходимо, чтобы бот мог выдать роли верификации и связать правильный аккаунт.',
      step2Title: 'Подтвердите Discord', step2Text: 'Проверим ваш Discord ID и убедимся, что вы состоите на сервере TRP RP.',
      step3Title: 'Подтвердите Roblox', step3Text: 'Войдите на сайте Roblox, проверьте оба имени и нажмите «Связать аккаунты».',
      securityLabel: 'ДАННЫЕ И БЕЗОПАСНОСТЬ', securityTitle: 'Только необходимые для верификации сведения',
      receivedTitle: 'Получаем', receivedText: 'ID и имена аккаунтов Discord и Roblox, аватары для подтверждения и результат проверки.',
      notReceivedTitle: 'Не получаем', notReceivedText: 'Пароли, личные сообщения, платёжные сведения и закрытые данные Roblox.',
      tokensTitle: 'OAuth-токены', tokensText: 'После получения данных профилей запрашиваем отзыв токенов. В базе проекта они не сохраняются.',
      footerText: 'Официальная OAuth 2.0-верификация Roblox для сообщества TRP RP.'
    }
  };

  let language;
  try { language = localStorage.getItem('trp-oauth-language'); } catch {}
  if (!copy[language]) language = navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';

  function applyLanguage(next) {
    language = copy[next] ? next : 'en';
    try { localStorage.setItem('trp-oauth-language', language); } catch {}
    document.documentElement.lang = language;
    document.querySelectorAll('[data-copy]').forEach(element => {
      const value = copy[language][element.dataset.copy];
      if (value) element.textContent = value;
    });
    const start = document.getElementById('start-verification');
    const url = new URL(startUrl);
    url.searchParams.set('language', language);
    start.href = url.toString();
    document.getElementById('language-toggle').textContent = language === 'ru' ? 'EN' : 'RU';
  }

  document.getElementById('language-toggle').addEventListener('click', () => {
    applyLanguage(language === 'ru' ? 'en' : 'ru');
  });
  applyLanguage(language);
})();
