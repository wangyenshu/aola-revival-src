package mmo.activity121129.huanfinalchallenge
{
   /** REVIVAL. The stand-in of the lost film of 幻极 won (huanfinalmovie): FilmStandIn. The file holds the film of 灵极 bought too. */
   public class HFWinMovie extends FilmStandIn
   {
      private static const BUY:Class = HFBuyMovie;

      public function HFWinMovie()
      {
         super("你战胜了幻极！");
      }
   }
}
