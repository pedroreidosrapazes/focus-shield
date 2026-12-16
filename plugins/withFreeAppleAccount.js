const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Remove entitlements que exigem conta paga da Apple (como Push Notifications /
 * aps-environment injetado automaticamente pelo plugin do expo-notifications),
 * mantendo o projeto compatível com assinatura gratuita (Impactor/Sideloadly/AltStore)
 * e notificações locais padrão.
 */
module.exports = function withFreeAppleAccount(config) {
  return withEntitlementsPlist(config, (modConfig) => {
    delete modConfig.modResults['aps-environment'];
    delete modConfig.modResults['com.apple.developer.family-controls'];
    return modConfig;
  });
};
