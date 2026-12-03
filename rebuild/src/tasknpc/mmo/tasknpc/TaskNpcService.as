package mmo.tasknpc
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.TimerEvent;
   import flash.geom.Point;
   import flash.utils.Timer;
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.TaskNpcPanelConfig;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   import mmo.revival.RLog;

   /**
    * REBUILT task/tasknpc (mmo.tasknpc.TaskNpcService, ITaskNpcService).
    *
    * Puts the scene NPCs of each room into the scene (artwork: the original
    * tasknpc/npc<id>.swf files, class mmo.tasknpc.Npc<id>_<view>), shows their
    * names and greeting bubbles, and opens the NPC conversation panel: on a
    * click, for the conversations scenes ask for by name
    * (showNpcPanelFreely), and for the XML ones they build themselves
    * (showNpcPanelFreelyByXml). Choices send TaskEvent.ON_TASK_ACTION as the
    * 2013 panel did, which is how scenes react to them.
    *
    * Data: SceneNpcData and FreeTalkData (tools/gen_npc_data.py, from the later
    * module); names and greetings from task/tasknpcdefine (the later data
    * module, mmo.tasknpcdefine.NpcNames / NpcDefaultTalk); the conversations
    * of the 2012 story quests in TaskTalkData (tools/gen_tasks.py, from the
    * later module's NpcPanelConfig): "npc_step_scene" while that step is
    * being done, and start talks "npc_task_scene" while that task can start.
    * As in the later TaskNpcManager, a click on an NPC opens its task talk
    * when it has one, and task NPCs (type 2) stand in their scene only while
    * they have something to say for a task.
    */
   public class TaskNpcService extends Sprite implements ITaskNpcService
   {
      /**
       * The namespace of the later ITaskNpcService's methods. Task scripts
       * compiled against the later interface call setTaskNpcPanelConfig and
       * updateNpc in it (callproperty QName(Namespace("mmo.interfaces.task:
       * ITaskNpcService"), …)); the 2013 interface this class implements
       * does not have them, so they are defined in it here by hand.
       */
      namespace later_itf = "mmo.interfaces.task:ITaskNpcService";

      private static var _instance:TaskNpcService;
      private var npcs:Object = {};
      private var interactions:Object = {};
      /** NPCs of the room standing for an activity's boss of the same name (standFor), this room only. */
      private var standing:Object = {};
      /** NPCs a script took out of the room (removeNpcFromScene): a stand-in does not bring them back. */
      private var hidden:Object = {};
      /**
       * NPCs a script put in the room (addNpcToScene, addSeveralNpcToScene), this room only: they stay when the
       * tasks change, as a quest's NPC its script brings in stays though no talk of the step is his (谁动了法拉帝的
       * 电池装置's 法拉帝, task665's Task673Initialler, beside the 碎屑 of the step before), until it takes them out.
       */
      private var placed:Object = {};
      private var bubbleTimer:Timer;
      private var defineReady:Boolean;

      public function TaskNpcService()
      {
         super();
         _instance = this;
      }

      public static function get instance():TaskNpcService
      {
         return _instance;
      }

      public function init():void
      {
         try { TaskTalkData.fill(taskTalkConfig, starterTalkConfig); } catch (e:Error) { RLog.error("tasknpc: task talk", e); }
         for each (var ev:String in [TaskEvent.ON_GET_TASKS, TaskEvent.ON_USER_TASK_ADD, TaskEvent.ON_USER_TASK_FINISH, TaskEvent.ON_USER_TASK_DROP])
            TaskEventDispatcher.instance.addEventListener(ev, onTasksChanged);
         SimpleCustomLoader.loadSingleResource("task/tasknpcdefine", "mmo.tasknpcdefine.TaskNpcDefine", LoadingSpriteType.NONE, "",
            function(o:Object):void
            {
               defineReady = true;
               if (SceneManager.getInstance().loadedSceneInfo) initNpc();
            });
         SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED, onSceneInited);
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, onSceneUnload);
         bubbleTimer = new Timer(7000);
         bubbleTimer.addEventListener(TimerEvent.TIMER, onBubbleTick);
         bubbleTimer.start();
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      /**
       * Rooms that are one room under two names: 流星购物街 is installed as scene/starshopping too
       * (the 道具店 leads back there), the same scene as scene/starland, whose name the NPC tables
       * use. Its NPCs (芭芭拉 …) are looked up by that name, or the room came in empty.
       */
      private static const SAME_ROOM:Object = {starshopping: "starland"};

      public static function npcScene(name:String):String
      {
         return SAME_ROOM[name] != null ? String(SAME_ROOM[name]) : name;
      }

      private function onSceneInited(e:SceneManagerEvent):void
      {
         initNpc();
      }

      private function onSceneUnload(e:SceneManagerEvent):void
      {
         taskTalks = {};
         standing = {};
         hidden = {};
         placed = {};
         clearNpcs();
         NpcTalkPanel.closeCurrent();
      }

      // ---------------------------------------------------------------- names

      public static function npcName(id:int):String
      {
         try
         {
            var c:Object = getDefinitionByName("mmo.tasknpcdefine.NpcNames");
            var n:* = c.Config[id];
            if (n != null) return String(n);
         }
         catch (e:Error) {}
         return "";
      }

      /**
       * RECONSTRUCTED greetings for NPCs whose later default talk speaks of
       * later stories (维克's 礼箱 and 亚特兰蒂斯): lines of the era's own
       * conversations instead (维克's is his reply in the delivery talk
       * carrierBearLearnSkillTalk_13). 泰勒's later line announces the second
       * 最强亚比训练师大赛 of 12 June (2013); the first was his in the winter of
       * 2012/13 (era task panel tp3159: 原来泰勒要举行最强训练师大赛): his line
       * without the date and the 第二届. 麦哲伦 says his own line of the 2013 data
       * (达斯特……每年都会与你们有交集呢): no greeting is made up for him.
       */
      private static const ERA_TALK:Object = {
         13:["嗯，最近收到的挑战信越来越多啦！不过难不倒我异星使者维克的。"],
         827: ["最强亚比训练师大赛开始啦，记得准时参加！"]
      };

      /**
       * The NPCs of the era npcchallenge/npcchallengeservice (ChallengeConfig):
       * id -> scene. Their panel offers the challenge (TaskEvent action
       * "npcchallenge<id>", which that service answers with npcChallenge_talk).
       * The 2013 choice text is lost (RECONSTRUCTED).
       */
      private static const CHALLENGE:Object = {
         13: "maintown1", 35: "starland", 145: "bluesquare", 14: "helloschool", 3: "toolshop",
         26: "fastclub", 142: "bluesquare", 32: "furnitureshop", 31: "clothesshop", 172: "bluesquare", 312: "temple6"
      };

      public static function defaultTalk(id:int):Array
      {
         if (ERA_TALK[id] != null) return ERA_TALK[id] as Array;
         try
         {
            var c:Object = getDefinitionByName("mmo.tasknpcdefine.NpcDefaultTalk");
            var a:Array = c.DefaultConfig[id] as Array;
            if (a != null && a.length > 0) return a;
         }
         catch (e:Error) {}
         return null;
      }

      // ---------------------------------------------------------------- NPCs in the scene

      public function initNpc():void
      {
         clearNpcs();
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         if (info == null) return;
         // Scenes without NPCs of their own still announce ON_INITED_NPC: task scripts wait for it.
         var scene:String = npcScene(info.sceneName);
         var list:Array = (SceneNpcData.SCENES[scene] as Array) || [];
         for each (var row:Array in list)
         {
            // Task NPCs come with their tasks; the hosts of their rooms are always there.
            if (row[4] != 0 && !isResident(row[0], scene) && taskTalksOf(row[0], scene).length == 0 && !standing[row[0]]) continue;
            place(row[0], row[1], row[2], row[3]);
         }
         for each (var host:Array in (HOSTS[scene] as Array) || []) place(host[0], host[1], host[2], host[3]);
         oneOfEach(scene);
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_INITED_NPC, {sceneName: info.sceneName}));
      }

      /** Tasks changed: task NPCs come and go, marks follow. */
      private function onTasksChanged(e:TaskEvent):void
      {
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         if (info == null || SceneManager.getInstance().isLoading) return;
         var scene:String = npcScene(info.sceneName);
         for each (var row:Array in (SceneNpcData.SCENES[scene] as Array) || [])
         {
            if (row[4] == 0 || isResident(row[0], scene)) continue;
            var has:Boolean = taskTalksOf(row[0], scene).length > 0 || (standing[row[0]] && !hidden[row[0]]);
            if (has && npcs[row[0]] == null && !hidden[row[0]]) place(row[0], row[1], row[2], row[3]);
            else if (!has && npcs[row[0]] != null && taskTalks[row[0]] == null && !placed[row[0]]) dropNpc(row[0]);
         }
         oneOfEach(scene);
         for (var k:String in npcs) Npc(npcs[k]).setTaskMark(hasTaskTalk(int(k)));
      }

      /**
       * One person stands once in a room: the later table has some twice under two ids, a host
       * of the room (always there) and a task NPC (with a quest's talk): 吉蒂 15 and 2 in 艾希区.
       * While the task NPC is there the host of the same name steps aside (its quest talks are
       * the task NPC's own), and comes back when it goes. Until the player's tasks are known
       * (TaskService.ready, the first room of a login) such a host keeps aside too, as its task NPC
       * may come with them: it is shown, if at all, once they are (ON_GET_TASKS), not shown and
       * then taken away. The host is told before its picture is in (Npc.setAway): it was let be
       * while it had none, and stood there till the next change of tasks.
       */
      private function oneOfEach(scene:String):void
      {
         var rows:Array = (SceneNpcData.SCENES[scene] as Array) || [];
         var known:Boolean = tasksKnown();
         var taskNames:Object = {};
         for each (var r:Array in rows)
            if (r[4] != 0 && (npcs[r[0]] != null || !known)) taskNames[npcName(r[0])] = true;
         for each (var h:Array in rows)
         {
            if (h[4] != 0) continue;
            var host:Npc = npcs[h[0]] as Npc;
            if (host == null) continue;
            host.setAway(taskNames[npcName(h[0])] == true && npcName(h[0]) != "");
         }
      }

      /** The player's tasks have come (TaskService.ready), so which task NPCs stand is known. */
      private static function tasksKnown():Boolean
      {
         var ts:ITaskService = taskService();
         return ts != null && !(Object(ts).hasOwnProperty("ready") && !Object(ts).ready);
      }

      /**
       * NPCs the later scene table marks as task NPCs that were the hosts of
       * their rooms in 2012 and stood there whatever the tasks: 贝鲁特博士 (11)
       * in the 亚比研究中心 (his era default talk is in ERA_TALK / NpcDefaultTalk). 修罗 (517) in
       * 奇灵神树: the room's January 2013 scene, with the buttons of 修罗's and 凯撒's challenges, is
       * lost; he stands there and offers them (control ScenePatches MENUS; RECONSTRUCTED).
       * 狼王迪洛斯 (744) and 夜王狄米特 (750) on the 魂塔顶端: the opener of their activity of February
       * 2013 is lost (the room's 2014 file has none); they stand there and offer it. 冰宫守卫 (81)
       * by the 幻影冰宫's door, whose 奖章 he exchanges (fbservice/fbexchange).
       */
      private static const RESIDENTS:Object = {"yabistudy": [11], "yabistudycopy": [11], "hexagrampalace3": [517],
         "bailingstar4": [744, 750], "aixiscene4": [81]};

      /**
       * NPCs the later scene table does not place, standing where a room's lost button was and
       * offering its panel (control ScenePatches MENUS; RECONSTRUCTED). The rooms' surviving files
       * have the panels' openers but no button for them any more; baseservice/scenearrow's arrows
       * (mysticearth4_at_20121101_schwarzenegger, mysticocean5_at_20121204_PoseidonChallenge,
       * msevenstar5_sb_20121220_abyssevil) show where they were: 施瓦辛格 (817) in 零时迷城, 波塞冬
       * (853) in 海洋神域, 赤翼魔龙王 (862) in 深渊魔域; 拉诺斯 (795) in 天神圣殿, whose 2012 room has
       * no opener for the 天空之神's challenge. 狼王迪洛斯 (744) on the 魂塔顶端 stands aside from
       * 洛洛, whose place the later table gives him too. The guards of the 副本's doors, whose 奖章
       * exchange (fbservice/fbexchange) the later table no longer places: 倒立金字塔守卫 (131) by the
       * pyramid, 蚁兵守卫 (181) below the 蚁族王朝's throne, and 馆长阿提斯特 (185) by the 恐龙博物馆's
       * machine (冰宫守卫, 81, is the later table's, kept in aixiscene4: RESIDENTS). [id, view, x, y]
       */
      private static const HOSTS:Object = {"cloudstar6": [[795, 1, 650, 330]], "mysticearth4": [[817, 1, 705, 300]],
         "mysticocean5": [[853, 1, 410, 230]], "msevenstar5": [[862, 1, 300, 240]], "bailingstar4": [[744, 2, 600, 450]],
         "suolide2": [[131, 1, 330, 250]], "siwude4": [[181, 1, 590, 330]], "yishuzhidu6": [[185, 1, 240, 300]]};

      private static function isResident(npcId:int, scene:String):Boolean
      {
         var a:Array = RESIDENTS[scene] as Array;
         return a != null && a.indexOf(npcId) >= 0;
      }

      /**
       * REBUILT: the NPC of the room stands for an activity's boss of the same name, whose picture is lost
       * (星际寻宝's 摩格 in 火山山口 beside 摩格 himself, there with his quests): one of each, the boss's
       * challenge a choice of his talk (addNpcInteraction; DailyActivityService). He comes as the room's
       * table places him, unless a quest's script has taken him away for now (摩格的三个愿望's 火炉).
       */
      public function standFor(npcId:int):void
      {
         standing[npcId] = true;
         if (npcs[npcId] != null || hidden[npcId]) return;
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         if (info == null) return;
         for each (var row:Array in (SceneNpcData.SCENES[npcScene(info.sceneName)] as Array) || [])
         {
            if (row[0] != npcId) continue;
            place(row[0], row[1], row[2], row[3]);
            oneOfEach(npcScene(info.sceneName));
            return;
         }
      }

      public function addNpcToScene(npcId:int, viewId:int, taskId:int, x:int, y:int):void
      {
         placed[npcId] = true;
         place(npcId, viewId, x, y);
      }

      /** An NPC in the room, as its table, a stand-in or a script puts it. */
      private function place(npcId:int, viewId:int, x:int, y:int):void
      {
         delete hidden[npcId];
         dropNpc(npcId);
         var npc:Npc = new Npc(npcId, viewId, x, y, onNpcClick);
         npcs[npcId] = npc;
         npc.load();
         if (hasTaskTalk(npcId)) npc.setTaskMark(true);
      }

      public function addSeveralNpcToScene(list:Array):void
      {
         for each (var o:Object in list)
         {
            if (o is Array) addNpcToScene(o[0], o[1], -1, o[2], o[3]);
            else if (o != null && o.hasOwnProperty("npcId")) addNpcToScene(o.npcId, o.viewId, -1, o.x, o.y);
            else if (o is int || o is Number) addKnownNpc(int(o));
         }
      }

      private function addKnownNpc(id:int):void
      {
         for each (var list:Array in SceneNpcData.SCENES)
         {
            for each (var row:Array in list)
            {
               if (row[0] == id)
               {
                  place(row[0], row[1], row[2], row[3]);
                  return;
               }
            }
         }
      }

      public function removeSeveralNpcToScene(list:Array):void
      {
         for each (var o:* in list) removeNpcFromScene(o is Object && o.hasOwnProperty("npcId") ? o.npcId : int(o));
      }

      public function removeNpcFromScene(npcId:int):void
      {
         hidden[npcId] = true;
         delete placed[npcId];
         dropNpc(npcId);
      }

      private function dropNpc(npcId:int):void
      {
         var npc:Npc = npcs[npcId] as Npc;
         if (npc == null) return;
         npc.dispose();
         delete npcs[npcId];
      }

      public function getNpcView(npcId:int):DisplayObject
      {
         var npc:Npc = npcs[npcId] as Npc;
         return npc ? npc.view : null;
      }

      public function changeNpcView(npcId:int, viewId:int, at:Point = null):void
      {
         var npc:Npc = npcs[npcId] as Npc;
         if (npc == null) return;
         var x:int = at ? at.x : npc.x;
         var y:int = at ? at.y : npc.y;
         place(npcId, viewId, x, y);
      }

      public function getSceneNpcInfo(scene:String):Array
      {
         var out:Array = [];
         for each (var row:Array in (SceneNpcData.SCENES[npcScene(scene)] as Array) || [])
         {
            out.push({npcId: row[0], viewId: row[1], x: row[2], y: row[3], type: row[4]});
         }
         return out;
      }

      private function clearNpcs():void
      {
         for (var k:String in npcs) Npc(npcs[k]).dispose();
         npcs = {};
      }

      private function onBubbleTick(e:TimerEvent):void
      {
         var list:Array = [];
         for (var k:String in npcs)
         {
            var n:Npc = npcs[k] as Npc;
            if (n.view != null && defaultTalk(n.id) != null) list.push(n);
         }
         if (list.length == 0 || NpcTalkPanel.isOpen) return;
         var pick:Npc = list[int(Math.random() * list.length)];
         var lines:Array = defaultTalk(pick.id);
         pick.say(lines[int(Math.random() * lines.length)]);
      }

      // ---------------------------------------------------------------- conversations

      /** Test hook (tests/e2e, the control's "npc" command): click an NPC of the scene. */
      public function debugClick(npcId:int):String
      {
         var npc:Npc = npcs[npcId] as Npc;
         if (npc == null) return "no npc " + npcId;
         onNpcClick(npc);
         return "ok";
      }

      private function onNpcClick(npc:Npc):void
      {
         var talk:XML = taskTalks[npc.id] as XML;
         if (talk != null)
         {
            NpcTalkPanel.show(talk, npc.id);
            return;
         }
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         var list:Array = info ? taskTalksOf(npc.id, npcScene(info.sceneName)) : [];
         var extra:Array = (interactions[npc.id] as Array) || [];
         if (list.length == 1 && extra.length == 0)
         {
            NpcTalkPanel.show(list[0].xml, npc.id);
            return;
         }
         if (list.length > 1 || (list.length == 1 && extra.length > 0))
         {
            // Several tasks with this NPC, or a task and the choices a room gave him: name them, as the
            // later panel does.
            var lines:Array = defaultTalk(npc.id);
            var menu:XML = <config><context/></config>;
            menu.context.@npcId = npc.id;
            menu.context.@str = lines ? lines[0] : "你好，小奥拉！";
            for each (var o:Object in list)
            {
               var c:XML = <choice/>;
               c.@str = "【任务】" + o.name;
               for each (var ctx:XML in XML(o.xml).context) c.appendChild(ctx.copy());
               menu.context.appendChild(c);
            }
            for each (var it:Object in extra)
            {
               var e:XML = <choice/>;
               e.@str = it.text;
               e.@action = it.action;
               menu.context.appendChild(e);
            }
            NpcTalkPanel.show(menu, npc.id);
            return;
         }
         showNpcPanel(npc.id, -1, null);
      }

      // ---------------------------------------------------------------- task conversations

      private var taskTalks:Object = {};
      private var taskTalkConfig:Object = {};
      private var starterTalkConfig:Object = {};
      private var freeTalkConfig:Object = {};

      private static function taskService():ITaskService
      {
         return ServiceContainer.getService(ITaskService) as ITaskService;
      }

      /**
       * The task talks of an NPC in a scene (the later NpcPanelConfig.
       * getDoingTaskTalkXmlByNpc): for every task being done, the talk of its
       * current step; for every task that can start, its start talk.
       */
      private function taskTalksOf(npcId:int, scene:String):Array
      {
         var out:Array = [];
         var ts:ITaskService = taskService();
         if (ts == null || (Object(ts).hasOwnProperty("ready") && !Object(ts).ready)) return out;
         for each (var id:int in ts.getDoingTaskIds())
         {
            var step:int = ts.getTaskDoingStep(id);
            var x:XML = taskTalkConfig[npcId + "_" + step + "_" + scene] as XML;
            if (x != null) out.push({task: id, xml: x, name: nameOf(ts, id)});
         }
         for (var k:String in starterTalkConfig)
         {
            var p:Array = k.split("_");
            if (p.length != 3 || int(p[0]) != npcId || p[2] != scene || !ts.isTaskCanStart(int(p[1]))) continue;
            out.push({task: int(p[1]), xml: starterTalkConfig[k], name: nameOf(ts, int(p[1]))});
         }
         return out;
      }

      private static function nameOf(ts:ITaskService, id:int):String
      {
         var s:Object = ts.getTaskStarter(id);
         return s ? String(s.taskName) : "";
      }

      private function hasTaskTalk(npcId:int):Boolean
      {
         if (taskTalks[npcId] != null) return true;
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         return info != null && taskTalksOf(npcId, npcScene(info.sceneName)).length > 0;
      }

      /**
       * REBUILT helper for the task scripts (not in the 2013 interface): while
       * a step is being done, a click on this NPC opens the step's
       * conversation instead of the greeting. Cleared with the scene.
       */
      public function setTaskTalk(npcId:int, xml:XML):void
      {
         if (xml == null) delete taskTalks[npcId];
         else taskTalks[npcId] = xml;
         var npc:Npc = npcs[npcId] as Npc;
         if (npc != null) npc.setTaskMark(xml != null);
      }

      /**
       * Conversations a task script names "npcId_taskId_from", for showNpcPanel:
       * a map of them, or a later TaskNpcPanelConfig (its task talks, start
       * talks and free talks, merged as the later NpcPanelConfig does).
       */
      public function setTaskNpcPanelConfig(config:Object):void
      {
         var k:String;
         var c:TaskNpcPanelConfig = config as TaskNpcPanelConfig;
         if (c == null)
         {
            for (k in config) taskTalkConfig[k] = config[k];
            return;
         }
         for (k in c.npcFreeTaskTalkConfig) freeTalkConfig[k] = c.npcFreeTaskTalkConfig[k];
         for (k in c.npcTaskTalkConfig) taskTalkConfig[k] = c.npcTaskTalkConfig[k];
         for (k in c.npcStarterTalkConfig) starterTalkConfig[k] = c.npcStarterTalkConfig[k];
      }

      /** The later updateNpc: task NPCs of the scene come and go, marks follow (TaskNpcManager.freshNpc). */
      public function updateNpc():void
      {
         onTasksChanged(null);
      }

      /** LATER ITaskNpcService.setTaskNpcPanelConfig (see later_itf). */
      later_itf function setTaskNpcPanelConfig(config:TaskNpcPanelConfig):void
      {
         this.setTaskNpcPanelConfig(config);
      }

      /** LATER ITaskNpcService.updateNpc (see later_itf). */
      later_itf function updateNpc():void
      {
         this.updateNpc();
      }

      /** The NPC's own panel: a greeting, plus the choices scenes added with addNpcInteraction. */
      public function showNpcPanel(npcId:int, taskId:int, from:String):void
      {
         var key:String = npcId + "_" + taskId + "_" + from;
         var named:XML = (taskTalkConfig[key] || starterTalkConfig[key]) as XML;
         if (named == null && taskId > 0)
         {
            // REBUILT fallback: a 2012 script may name a talk the later tables
            // keep under another NPC of the same task and place.
            for each (var conf:Object in [taskTalkConfig, starterTalkConfig])
            {
               for (var k:String in conf)
               {
                  var p:Array = k.split("_");
                  if (p.length == 3 && int(p[1]) == taskId && p[2] == from)
                  {
                     named = conf[k] as XML;
                     npcId = int(p[0]);
                     break;
                  }
               }
               if (named != null) break;
            }
         }
         if (named == null && taskId > 0)
         {
            // REBUILT fallback: a talk the later tables lost under its 2012 name ("1115talk1",
            // "firstTalk", "afterMovie2782") when the task has only one talk left: that one (the
            // step's own conversation, whose choice carries the task on).
            var only:Array = [];
            for each (var conf2:Object in [taskTalkConfig, starterTalkConfig])
            {
               for (var k2:String in conf2)
               {
                  var p2:Array = k2.split("_");
                  if (p2.length >= 3 && int(p2[1]) == taskId && only.indexOf(k2) < 0) only.push(k2);
               }
            }
            if (only.length == 1)
            {
               named = (taskTalkConfig[only[0]] || starterTalkConfig[only[0]]) as XML;
               npcId = int(String(only[0]).split("_")[0]);
               RLog.log("tasknpc: " + key + " is lost, its task's one talk " + only[0] + " instead");
            }
         }
         if (named != null)
         {
            NpcTalkPanel.show(named, npcId);
            return;
         }
         var lines:Array = defaultTalk(npcId);
         var text:String = lines ? lines[int(Math.random() * lines.length)] : "你好，小奥拉！";
         var xml:XML = <config><context/></config>;
         xml.context.@npcId = npcId;
         xml.context.@str = text;
         var extra:Array = interactions[npcId] as Array;
         for each (var it:Object in extra || [])
         {
            var c:XML = <choice/>;
            c.@str = it.text;
            c.@action = it.action;
            xml.context.appendChild(c);
         }
         var here:Object = SceneManager.getInstance().loadedSceneInfo;
         if (CHALLENGE[npcId] != null && here != null && npcScene(here.sceneName) == CHALLENGE[npcId])
         {
            var ch:XML = <choice str="我要和你进行亚比对战！"/>;
            ch.@action = "npcchallenge" + npcId;
            xml.context.appendChild(ch);
         }
         NpcTalkPanel.show(xml, npcId);
      }

      public function showNpcPanelFreely(name:String, npcId:int, iconId:int = 1):void
      {
         if (freeTalkConfig[name] is XML)
         {
            NpcTalkPanel.show(freeTalkConfig[name] as XML, npcId, iconId);
            return;
         }
         // REBUILT: a free talk the tables lost, kept by the quests' supplement under its own name (理想职业-星际艺人's
         // "72_starland_withClothes" …).
         if (taskTalkConfig[name] is XML)
         {
            NpcTalkPanel.show(taskTalkConfig[name] as XML, npcId, iconId);
            return;
         }
         var hit:XMLList = FreeTalkData.TALKS.t.(@k == name);
         if (hit.length() == 0) hit = VideoTalks.FREE.t.(@k == name);
         if (hit.length() == 0)
         {
            RLog.log("tasknpc: no conversation named " + name);
            showNpcPanel(npcId, -1, name);
            return;
         }
         NpcTalkPanel.show(XML(hit[0].config[0]), npcId, iconId);
      }

      /**
       * REVIVAL: a talk of a speaker who is no NPC of the tables (a 亚比 the scene patches stand in a room
       * for activities whose tiles are lost): its name and picture given.
       */
      public function showNpcPanelAs(xml:XML, name:String, picture:DisplayObject = null):void
      {
         NpcTalkPanel.showAs(xml, name, picture);
      }

      public function showNpcPanelFreelyByXml(xml:XML, npcId:int, iconId:int = 1):void
      {
         NpcTalkPanel.show(xml, npcId, iconId);
      }

      public function showHelloPanel(id:int):void
      {
         // REBUILT: a 2011 script's HELLO talk by its number (变异库斯特's -370 in 冰霜断崖): the supplement keeps it as
         // 1_<id>_hello; the others are the HELLO's own.
         if (taskTalkConfig["1_" + id + "_hello"] is XML)
         {
            NpcTalkPanel.show(taskTalkConfig["1_" + id + "_hello"] as XML, 1);
            return;
         }
         showNpcPanel(1, -1, "hello");
      }

      public function showSystemPanel(o:*):void
      {
         // REBUILT: a 2012 script names a system talk by its key (task499's "aftersaveangel", "fightfail_1"):
         // the supplement keeps it as 0_0_<key>.
         if (o is String && taskTalkConfig["0_0_" + o] is XML)
         {
            NpcTalkPanel.show(taskTalkConfig["0_0_" + o] as XML, 0);
            return;
         }
         if (o is XML) NpcTalkPanel.show(o as XML, 0);
         else if (o is String) NpcTalkPanel.show(XML("<config><context str=\"" + String(o).replace(/"/g, "&quot;") + "\"/></config>"), 0);
      }

      public function addNpcInteraction(npcId:int, text:String, action:String):void
      {
         var list:Array = interactions[npcId] as Array;
         if (list == null) interactions[npcId] = list = [];
         for each (var it:Object in list) if (it.action == action) return;
         list.push({text: text, action: action});
      }

      public function removeNpcInteraction(npcId:int, action:String):void
      {
         var list:Array = interactions[npcId] as Array;
         if (list == null) return;
         for (var i:int = list.length - 1; i >= 0; i--) if (list[i].action == action) list.splice(i, 1);
      }
   }
}
