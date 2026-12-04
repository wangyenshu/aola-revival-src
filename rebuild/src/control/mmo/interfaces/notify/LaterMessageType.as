package mmo.interfaces.notify
{
   /**
    * REVIVAL. The later MessageType's kinds of notice that the 2013 one lacks (its last, YASUI_GIFT, is 68): the build
    * renames MessageType to LaterMessageType in the panels that leave such a notice, which LaterNotifyService leaves out
    * (the 2013 notice strip has no words for them).
    */
   public class LaterMessageType
   {
      /** 绝版狂欢's (activity130704/outofprintpet): today's games left as its panel closes. */
      public static const OUTOFPRINTPET:int = 113;
      /** Kinds above this one are later ones. */
      public static const LAST_2013:int = 68;
   }
}
