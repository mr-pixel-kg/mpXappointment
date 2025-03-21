import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

const Preset = definePreset(Aura, {
    components: {
        card: {
            extend: {
                border: {
                    color: 'var(--p-content-border-color)',
                    width: '1px'
                }
            },
            css: ({ dt }) => `
                .p-card {
                    border: ${dt('card.border.width')} solid ${dt('card.border.color')};
                    box-shadow: none !important;
                }
            `
        }
    },
});

export default Preset;
