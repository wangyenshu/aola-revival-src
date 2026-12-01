package mmo.task135
{
   import mmo.framework.comm.PetClient;
   import mmo.framework.comm.PetClient2;
   import mmo.framework.comm.SocketClient;
   import mmo.revival.RComic;
   import mmo.revival.task.TaskScript;

   /**
    * REBUILT taskext/task135 (version 130110): 新手任务, the start of the 2012
    * newbie quest. The 2013 script is lost (the copy under its URL tells a
    * later story). This follows the official walkthrough of 19 December
    * 2011 (renwugonglue/3073) and the task panel taskpanel/tp135 ("奥拉星出现
    * 紧急情况，司令官麦哲伦命你急速前往指挥中心"); 麦哲伦's line about the 奥拉之辉
    * and its two answers are those of the walkthrough's screenshot. His words
    * before the fight are those of 4399's video 奥拉新手&勇气勋章 (video_5527,
    * the newbie quest of 2011, whose first part is the same: the attack, the
    * first 亚比, the fight); where no screenshot or video shows a line, HELLO
    * says the task panel's text with 好的。 Era films: task150res_newbiefightstart
    * (the VS before the fight), task136res_openbook0–2 (the story of the
    * 奥拉之辉), task146res_heroinfo (the three heroes), task138res_haludainfo
    * (哈鲁达). Not used: task138res_groupfight, where 哈鲁达's 达鲁 knocks the
    * player's three 亚比 out (a defeat of the 2011 story, not the win here).
    *
    *   136  anywhere: HELLO sends the new player to the 指挥中心 (maintown2);
    *        there 麦哲伦 tells of the attack
    *   137  麦哲伦: choose the first 亚比 (StarterPanel)
    *   138  the 机械废墟 (junglecopy): fight the 达斯特's 达达 (Lv2)
    *   139  麦哲伦: the 奥拉之辉; then off to 贝鲁特 (task 140)
    */
   public class Task135Initialler extends TaskScript
   {
      /** 麦哲伦's place in the 指挥中心 (he has none in the later NPC data). */
      private static const MAGELLAN:Array = [9, 1, 600, 330];
      private static const DADA:int = 322;
      private var fighting:Boolean;
      /** 麦哲伦's word before the fight (the video), in the 机械废墟 too and again after a lost fight. */
      private static const FIGHT:XML = <config>
            <context npcId="9" iconId="1" str="勇士，出战吧！">
               <choice str="我一定会胜利！" action="t138_fight"/>
            </context>
         </config>;

      public function Task135Initialler()
      {
         super(135);
      }

      override public function init():void
      {
         onFightEnd(fightEnded);
         super.init();
      }

      override protected function refresh():void
      {
         var s:String = scene;
         switch (step)
         {
            case 136:
               if (s == "maintown2") magellan("136", <config>
                     <context npcId="9" iconId="1" str="奥拉小勇士#username#，我们的飞船在前往艾夕区的途中遇到可恶的达斯特人突袭，他们一定是要阻止我们找回辉之碎片，现在我派你作为先锋出战！">
                        <choice str="达斯特人？">
                           <context npcId="9" iconId="1" str="达斯特人一直想抢夺我们的奥拉之辉，是宇宙中的邪恶势力！">
                              <choice str="放心吧！司令官！我一定会出色地完成任务！" taskId="136"/>
                           </context>
                        </choice>
                     </context>
                  </config>);
               else sayOnce("136go", 1, <config>
                     <context npcId="1" str="恭喜你，你已经踏上了奥拉星的探险旅程！奥拉星出现紧急情况，司令官麦哲伦命你急速前往指挥中心。">
                        <choice str="好的。" nextScene="maintown2"/>
                     </context>
                  </config>);
               break;
            case 137:
               if (s == "maintown2") magellan("137", <config>
                     <context npcId="9" iconId="1" str="很好！那就选择一只亚比随你出战吧！">
                        <choice str="好的！" action="t137_choose"/>
                     </context>
                  </config>);
               else backTo("137go");
               break;
            case 138:
               if (s == "junglecopy")
               {
                  sayHere("138fight", 9, FIGHT);
               }
               else if (s == "maintown2") magellan("138", <config>
                     <context npcId="9" iconId="1" str="勇士，出战吧！">
                        <choice str="我一定会胜利！" nextScene="junglecopy"/>
                     </context>
                  </config>);
               else backTo("138go");
               break;
            case 139:
               if (s == "maintown2") magellan("139", talk139());
               else sayOnce("139go", 1, <config>
                     <context npcId="1" str="恭喜你，你已经踏上了奥拉星的探险旅程！奥拉星出现紧急情况，司令官麦哲伦命你急速前往指挥中心。">
                        <choice str="好的。" nextScene="maintown2"/>
                     </context>
                  </config>);
               break;
         }
      }

      private static function talk139():XML
      {
         return <config>
               <context npcId="9" iconId="1" str="干得漂亮，#username#！可惜，奥拉之辉已经破碎成了辉之碎片，散落到了异空间中，三英雄也下落不明。">
                  <choice str="这究竟是怎么回事呢？" action="t139_history"/>
                  <choice str="我已经了解奥拉之辉的历史了。">
                     <context npcId="1" str="去亚比研究中心拜访一下博学多才的贝鲁特吧！">
                        <choice str="好的。" taskId="139" nextScene="sciencecopy"/>
                     </context>
                  </choice>
               </context>
            </config>;
      }

      /**
       * 麦哲伦 stands in the 指挥中心 with this conversation, and says it once: a moment
       * after arriving (the room and he are drawn first), at once when the step before
       * was just done in front of him.
       */
      private function magellan(key:String, xml:XML):void
      {
         addNpc(MAGELLAN[0], MAGELLAN[1], MAGELLAN[2], MAGELLAN[3]);
         setTalk(9, xml);
         if (stepChanged) sayOnce(key, 9, xml);
         else delay(600, function():void { sayOnce(key, 9, xml); });
      }

      private function backTo(key:String):void
      {
         sayOnce(key, 1, <config>
               <context npcId="1" str="恭喜你，你已经踏上了奥拉星的探险旅程！奥拉星出现紧急情况，司令官麦哲伦命你急速前往指挥中心。">
                  <choice str="好的。" nextScene="maintown2"/>
               </context>
            </config>);
      }

      override protected function onAction(a:String):void
      {
         switch (a)
         {
            case "t137_choose":
               new StarterPanel(function(race:int):void
               {
                  PetClient.instance.addPM(race, 5);
                  // The server answers in order: the 亚比 is in the bag before the step is done.
                  delay(100, function():void { finish(137); });
               }).show();
               break;
            case "t138_fight":
               startFight();
               break;
            case "t139_history":
               var c:int = color();
               RComic.play("taskres/task136res_openbook" + c, "mmo.task136.OpenBook" + c, function():void
               {
                  RComic.play("taskres/task146res_heroinfo", "mmmo.task146.HeroInfo", function():void
                  {
                     RComic.play("taskres/task138res_haludainfo", "mmo.task137.HaludaInfo", function():void { say(9, talk139()); });
                  });
               });
               break;
         }
      }

      private function startFight():void
      {
         if (fighting) return;
         fighting = true;
         RComic.play("taskres/task150res_newbiefightstart", "mmo.task150.NewBieFSMc", function():void
         {
            PetClient2.instance.startPKWithRobot(DADA, 2, true, -1);
         }, false);
      }

      private function fightEnded(r:Object):void
      {
         if (step != 138 || scene != "junglecopy") return;
         fighting = false;
         if (r.isWin)
         {
            // Won: the 达斯特 are driven off (HELLO says so in the 机械废墟, step 139).
            finish(138);
            return;
         }
         // The 亚比 get their strength back for another go.
         SocketClient.instance.sendXtMessage("PocketMonsterExtension", "revival_heal", {});
         say(9, FIGHT);
      }
   }
}
