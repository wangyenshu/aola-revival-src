package mmo.play.activity.helper
{
   /**
    * LATER (2014; RECONSTRUCTED: the later class is lost): count of the array's items in a random order,
    * without one taken twice. 龙魂经验迷宫 (activity140815/dragonsoulexpmaze) places its 10 宝箱 among
    * its 13 places with it (the whole array, shuffled).
    */
   public class RandomUtil
   {
      public static function getRandomFromArray(source:Array, count:int):Array
      {
         var left:Array = source.concat();
         var out:Array = [];
         while (out.length < count && left.length > 0)
         {
            out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
         }
         return out;
      }
   }
}
