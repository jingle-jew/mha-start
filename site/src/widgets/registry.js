import {WIDGETS} from '../core/model.js';
import {clockConfig,clockWidget} from './clock-widget.js';
import {githubConfig,githubWidget} from './github-widget.js';
import {notesWidget} from './notes-widget.js';
import {tasksWidget} from './tasks-widget.js';
import {weatherConfig,weatherWidget} from './weather-widget.js';
import {field,input} from '../ui/dom.js';

function taskConfig(body,config) {
  const show=input('checkbox',{checked:config.showDone});
  body.append(field('Afficher les tâches terminées',show));
  return ()=>({showDone:show.checked});
}
const implementations={
  weather:{render:weatherWidget,configure:weatherConfig}, notes:{render:notesWidget},
  tasks:{render:tasksWidget,configure:taskConfig}, github:{render:githubWidget,configure:githubConfig},
  clock:{render:clockWidget,configure:clockConfig},
};
export const registry=Object.fromEntries(Object.entries(WIDGETS).map(([id,definition])=>[id,{
  ...definition,id,...implementations[id],storage:['weather','github'].includes(id)?'cache et paramètres':'données locales',
}]));
