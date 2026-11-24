package mmo.phoenix.learnskill
{
   import flash.display.Sprite;
   import mmo.common.ProgressFullSprite;
   import mmo.interfaces.IShowDataPanel;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.revival.RLog;

   /**
    * REVIVAL. 赤羽神功秘籍 of 朱雀神殿 as it was from September 2012. The room's button (scene/temple16)
    * and the 修炼台's 技能书 (phoenix/evolutionpanel) ask for its first panel (phoenix/learnskillpanel
    * of May 2012: the skills for 黄, 绿 and 蓝卷轴 at Lv40 to 65); this opens the panel of September
    * 2012 instead (phoenixnew/learnskillpanelnew: 5 赤羽卷轴 a skill at Lv30, which 忍术修炼 gives).
    */
   public class LearnSkillPanel extends Sprite implements IShowDataPanel
   {
      public function showPanelByData(data:Object):void
      {
         ProgressFullSprite.show();
         ResScheduler.getResource("phoenixnew/learnskillpanelnew", function(panel:*):void
         {
            ProgressFullSprite.close();
            try
            {
               panel.showPanel(null);
            }
            catch (e:Error)
            {
               RLog.error("phoenixnew/learnskillpanelnew", e);
            }
         }, "mmo.phoenixnew.learnskill.LearnSkillPanel");
      }

      public function dispose():void
      {
      }
   }
}
