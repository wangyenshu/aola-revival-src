package mmo.taskpanelnew
{
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.data.TaskStarter;

   /**
    * REBUILT: how the 任务 panel orders the quests (the 2013 panel's tabs 最新探索 and 奥拉历险: places,
    * each place's areas, each area's quests). The January 2013 order is lost; the quests are the
    * revival's (TaskData's starters, those of before the 超系 era), their areas the starters' own
    * (the later TaskOrder's names for them), the places those of the 2013 world map; side quests and
    * the 引导 after the story.
    */
   public class QuestBook
   {
      /** [place, [area ids]]: the areas each place's list shows, in order. */
      public static const PLACES:Array = [
         ["奥拉星", [1, 2, 3, 4, 5, 9, 11]],
         ["风暴星系", [16, 17, 20, 21, 22, 23]],
         ["六芒星系", [25, 26, 27, 28, 29, 30, 31]],
         ["诺亚星系", [32, 33, 34, 35, 36, 37, 38, 39]],
         ["幻龙星系", [40, 41, 42, 43]],
         ["星辉之城", [48]],
         ["六龙星系", [53, 79, 80, 81, 82]],
         ["天启神界", [59, 60, 61]],
         ["支线任务", [102, 103, 116, 117, 118, 121]],
         ["新手引导", [200]]
      ];

      /**
       * The areas' names (the later TaskOrder's AREA_NAME_AND_ID; the 幻龙星系's, 星辉之城's and the side quests'
       * by their places; 艺术之都 (9) and 上古神殿 (300, under 其他任务) the revival's: tools/gen_tasks.py AREA_OF).
       */
      public static const AREA_NAMES:Object = {
         1: "艾夕区", 2: "索里德", 3: "思伍德", 4: "沃尔特", 5: "费尔区", 9: "艺术之都", 11: "宇宙风暴",
         16: "斗魂空间", 17: "巨人山脉", 20: "蔓藤峡谷", 21: "星云海洋", 22: "钻石岛", 23: "幽暗冥州",
         25: "美食之星", 26: "独角之星", 27: "童话之星", 28: "魔术之星", 29: "海枯之星", 30: "冰雪之星", 31: "六芒神殿",
         32: "雅克星", 33: "糖果星", 34: "风车谷", 35: "时钟之域", 36: "骑士王国", 37: "尖叫游乐园", 38: "音乐之都", 39: "白灵圣殿",
         40: "云端王国", 41: "大地迷城", 42: "海洋幻境", 43: "白夜山",
         48: "星诺家族",
         53: "新英雄战域", 79: "幻象孤岛", 80: "时空竞逐", 81: "光之大陆", 82: "冰翼之谜",
         59: "天启之门", 60: "天启四皇", 61: "天启之心",
         200: "引导任务", 300: "上古神殿"
      };

      public static const NEW:int = 0, DOING:int = 1, LOCKED:int = 2, DONE:int = 3;

      /** The quests the panel lists (TaskData's starters), by area: area -> [task id …] in order. */
      public static function byArea(ts:ITaskService):Object
      {
         var out:Object = {};
         var all:Object = ts != null ? ts.getTaskStarters() : null;
         for (var k:String in all)
         {
            var s:TaskStarter = all[k] as TaskStarter;
            if (s == null) continue;
            var a:int = s.area;
            (out[a] ||= []).push(int(k));
         }
         for (var a2:String in out) (out[a2] as Array).sort(Array.NUMERIC);
         return out;
      }

      public static function stateOf(ts:ITaskService, id:int):int
      {
         if (ts.isUserTaskDoing(id)) return DOING;
         if (ts.isUserTaskFinish(id)) return DONE;
         if (ts.isTaskCanStart(id)) return NEW;
         return LOCKED;
      }

      /** An area's name: its own, else the first of its quests'. */
      public static function areaName(ts:ITaskService, area:int, ids:Array):String
      {
         if (AREA_NAMES[area] != null) return String(AREA_NAMES[area]);
         var s:TaskStarter = ids && ids.length ? ts.getTaskStarter(int(ids[0])) : null;
         return s ? s.taskName : "其他";
      }

      /** The place lists of 奥拉历险: [[place, [[area, name, ids] …]] …], every area with a quest. */
      public static function places(ts:ITaskService):Array
      {
         var by:Object = byArea(ts);
         var seen:Object = {};
         var out:Array = [];
         for each (var p:Array in PLACES)
         {
            var areas:Array = [];
            for each (var a:int in p[1])
            {
               seen[a] = true;
               if (by[a] != null) areas.push([a, areaName(ts, a, by[a]), by[a]]);
            }
            if (areas.length) out.push([p[0], areas]);
         }
         var rest:Array = [];
         for (var k:String in by) if (!seen[k]) rest.push([int(k), areaName(ts, int(k), by[k]), by[k]]);
         if (rest.length)
         {
            rest.sortOn("0", Array.NUMERIC);
            out.push(["其他任务", rest]);
         }
         return out;
      }

      /** 最新探索: the quests that can start now and those being done, by area, newest areas first. */
      public static function latest(ts:ITaskService):Array
      {
         var out:Array = [];
         for each (var p:Array in places(ts))
         {
            for each (var a:Array in p[1])
            {
               var ids:Array = [];
               for each (var id:int in a[2])
               {
                  var st:int = stateOf(ts, id);
                  if (st == NEW || st == DOING) ids.push(id);
               }
               if (ids.length) out.push([a[0], a[1], ids]);
            }
         }
         // The story of the newest areas first, the side quests and the 引导 after.
         out.sort(function(x:Array, y:Array):int
         {
            var sx:Boolean = x[0] >= 100, sy:Boolean = y[0] >= 100;
            if (sx != sy) return sx ? 1 : -1;
            return int(y[0]) - int(x[0]);
         });
         return out;
      }

      /**
       * What finishing a quest gives, as its end panel shows it (server tasks.ts QUEST_REWARDS and
       * STORY_REWARD): [亚比经验, 晶币, 流星碎片, 晶豆], or null (the newbie quests, those whose end
       * panel is lost).
       */
      public static function reward(id:int, line:int):Array
      {
         switch (id)
         {
            case 160: return [6000, 500, 40, 0];
            case 166: return [6000, 500, 50, 0];
            case 1411: case 1652: return [1500, 500, 30, 0];
            case 1068: case 1434: case 1446: case 1477: return [10000, 0, 50, 100];
            case 1986: case 3022: case 3049: case 3062: case 3079: case 3091: return [2500, 1500, 40, 0];
            case 3108: case 3121: case 3132: case 3148: case 3174: return [3000, 2000, 50, 0];
            case 3191: case 3208: case 3232: case 3252: return [5000, 3000, 50, 0];
            case 135: case 140: case 150: case 1321: case 3330: case 3332: case 3336: case 3338: case 1416: return null;
         }
         return [5000, 3000, 80, 0];
      }
   }
}
