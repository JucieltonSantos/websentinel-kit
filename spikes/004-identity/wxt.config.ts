import { defineConfig } from 'wxt';
export default defineConfig({manifest:{name:'WebSentinelKit Identity Spike',description:'Local identity feasibility experiment',action:{default_title:'Select local fixture'},permissions:['activeTab','scripting','sidePanel','webRequest','webNavigation'],optional_permissions:['cookies'],optional_host_permissions:['https://127.0.0.1/*']}});
