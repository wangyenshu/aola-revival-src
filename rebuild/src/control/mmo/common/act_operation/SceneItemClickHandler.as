package mmo.common.act_operation
{
   import mmo.common.simplemoviehelper.ShowMovieOrCartoonHelper;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.common.datastructures.ResourceObject;

   /**
    * REVIVAL. The later client's SceneItemClickHandler (not in the January 2013 library): a scene's
    * activity tile of late 2013 plays its film the first time (remembered by key, for the player)
    * and then opens its panel (光翼联盟's 联盟守护者, 光石之阵's 迷阵, 迷宫冲关, 勇者之路 …).
    */
   public class SceneItemClickHandler
   {
      private var key:String;
      private var film:ResourceObject;
      private var panel:ResourceObject;

      public function SceneItemClickHandler(key:String, userName:String = null)
      {
         this.key = key;
      }

      public function setFirstMovieResInfo(res:ResourceObject):void
      {
         film = res;
      }

      public function setMovieEndPanelInfo(res:ResourceObject):void
      {
         panel = res;
      }

      /** The later shortcut (勇者之路's WayOfWarriorManager): the film the first time, then the panel. */
      public function showFirstMovieEndAndShowPanel(filmPath:String, filmCls:String, panelPath:String, panelCls:String):void
      {
         film = new ResourceObject(filmPath, filmCls);
         panel = new ResourceObject(panelPath, panelCls);
         execute();
      }

      public function execute():void
      {
         if (film != null && film.resPath) ShowMovieOrCartoonHelper.showMovieOrCartoon(true, film.resPath, film.clsName, openPanel, "sceneitem_" + key);
         else openPanel();
      }

      private function openPanel():void
      {
         if (panel == null || !panel.resPath) return;
         SimpleCustomLoader.loadSingleResource(panel.resPath, panel.clsName, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中……", function(p:*):void
         {
            if (p != null && p.hasOwnProperty("showPanel")) p.showPanel();
         });
      }
   }
}
