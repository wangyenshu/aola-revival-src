package mmo.interfaces.share
{
   /**
    * REVIVAL. The later IShareService's showSharePanelOfActivity (an activity's 分享 to the 奥拉's friends
    * on the web sites of 2014, with its reward for the first), which the 2013 client lacks: 究极天天's
    * panels (activity141031/jiujitiantian) ask it at their end and on 召集伙伴. The build renames
    * IShareService (and its methods' namespace) to LaterShare in those panels, ActShareData to
    * LaterShareData, and ServiceContainer to LaterServices, which hands out LaterShareService.
    */
   public interface LaterShare
   {
      function showSharePanelOfActivity(data:Object):void;
   }
}
