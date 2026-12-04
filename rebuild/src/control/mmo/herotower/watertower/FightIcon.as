package mmo.herotower.watertower
{
   import flash.display.MovieClip;

   /** REVIVAL. 冰晶巨塔's cursor over the trainer (its art file is lost): a sword. */
   public class FightIcon extends MovieClip
   {
      public function FightIcon()
      {
         super();
         graphics.lineStyle(3, 0x333333);
         graphics.moveTo(0, 0);
         graphics.lineTo(22, 22);
         graphics.lineStyle(4, 0x8B5A2B);
         graphics.moveTo(16, 24);
         graphics.lineTo(24, 16);
         graphics.lineStyle(2, 0xDDDDDD);
         graphics.moveTo(2, 0);
         graphics.lineTo(20, 18);
      }
   }
}
