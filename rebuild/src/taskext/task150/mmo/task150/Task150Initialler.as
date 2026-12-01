package mmo.task150
{
   import mmo.common.dialog.NewDialog;
   import mmo.revival.RComic;
   import mmo.revival.task.TaskScript;

   /**
    * REBUILT taskext/task150 (version 130110): 新手任务, the end of the 2012
    * newbie quest. The task panel taskpanel/tp150: "去指挥中心向司令官麦哲伦报告
    * 这一事件", reward 3000 HELLO experience and 2000 晶币 (paid by the
    * server). The walkthrough of December 2011 ends here: "最后，回到指挥中心向
    * 司令官麦哲伦汇报，新手任务就完成了。真正的探险正等待着我". The era comic
    * task147res_reword0–2 (version 130117) is the ceremony that ends it: 麦哲伦
    * gives the 奥拉勇士勋章. 麦哲伦 greets as he did in January 2012 (4399's
    * video 奥拉大决战) with the quest's button; HELLO's way back and 麦哲伦's
    * last words are those of 4399's video 奥拉新手&勇气勋章 (video_5527, the
    * newbie quest of 2011, which ends the same way: 艾夕区's 辉之碎片, then off).
    *
    *   152  指挥中心: report to 麦哲伦; the ceremony; 任务完成
    */
   public class Task150Initialler extends TaskScript
   {
      private static const MAGELLAN:Array = [9, 1, 600, 330];

      public function Task150Initialler()
      {
         super(150);
      }

      override protected function refresh():void
      {
         if (step != 152) return;
         if (scene == "maintown2")
         {
            var x:XML = <config>
                  <context npcId="9" iconId="1" str="小奥拉，你们就是我的家人，是我作为这个星球领袖所最珍视的存在。">
                     <choice str="新手任务" action="t152_ceremony"/>
                  </context>
               </config>;
            addNpc(MAGELLAN[0], MAGELLAN[1], MAGELLAN[2], MAGELLAN[3]);
            setTalk(9, x);
            delay(600, function():void { sayOnce("152", 9, x); });
         }
         else sayOnce("152go", 1, <config>
               <context npcId="1" str="主人，快按照箭头的提示，点击地图，到达飞船上的指挥中心吧！">
                  <choice str="好的！" nextScene="maintown2"/>
               </context>
            </config>);
      }

      override protected function onAction(a:String):void
      {
         if (a == "t152_end")
         {
            // The rewards the server pays with the last step (tp150).
            NewDialog.showSucceedMessage("新手任务完成！你获得了2000晶币，HELLO获得了3000点经验。");
            finish(152);
            return;
         }
         if (a != "t152_ceremony") return;
         var c:int = color();
         RComic.play("taskres/task147res_reword" + c, "mmo.task147.RewordMc" + c, function():void
         {
            say(9, <config>
                  <context npcId="9" iconId="1" str="传送核心发现艾夕区有辉之碎片的能量反应，相信你一定会有所发现的！">
                     <choice str="我一定会找回我们的辉之碎片！">
                        <context npcId="9" iconId="1" str="接下来的征程，就要靠自己勇敢去探索了！勇士，出发吧！">
                           <choice str="我一定会时刻锻炼自己！成为合格的奥拉勇士！" action="t152_end"/>
                        </context>
                     </choice>
                  </context>
               </config>);
         });
      }
   }
}
