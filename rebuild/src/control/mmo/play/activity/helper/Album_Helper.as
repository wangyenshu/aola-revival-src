package mmo.play.activity.helper
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import mmo.common.AlignKey;
   import mmo.common.DisplayUtil;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.avatar.AvatarEvent;
   import mmo.interfaces.avatar.IAlbumAvatarProxy;
   import mmo.interfaces.avatar.IAvatarService;
   import mmo.interfaces.material.clothes.IClothesService;
   import mmo.interfaces.material.clothes.LaterAvatarUtils;

   /**
    * REVIVAL. The later play.swf's Album_Helper (lost): one's own 形象 (the 形象卡's figure, without its background) drawn
    * into a clip at a width and height (光翼联盟's 公会 information panels: setAlbum(mcAlbum, 250, 500)), as 联盟's
    * 个人信息 (AllianceAvatarRefresher) draws it.
    */
   public class Album_Helper
   {
      public static function setAlbum(mc:MovieClip, w:Number, h:Number):void
      {
         if (mc == null) return;
         try
         {
            var avatars:IAvatarService = ServiceContainer.getService(IAvatarService) as IAvatarService;
            var clothes:IClothesService = ServiceContainer.getService(IClothesService) as IClothesService;
            var proxy:IAlbumAvatarProxy = avatars.getAlbumAvatarProxy(false);
            var done:Function = function(e:AvatarEvent):void
            {
               proxy.removeEventListener(AvatarEvent.AVATAR_SPRITE_COMPLETED, done);
               var sp:Sprite = proxy.getSprite();
               if (sp == null || sp.width <= 0 || sp.height <= 0) return;
               DisplayUtil.scaleDisplay(sp, w, h);
               DisplayUtil.alignDisplay(sp, mc, AlignKey.CENTER_MIDDLE);
               mc.addChild(sp);
            };
            proxy.addEventListener(AvatarEvent.AVATAR_SPRITE_COMPLETED, done);
            proxy.setAvatarInfo(LaterAvatarUtils.selectClothesExceptBeiJing(clothes.getMyAvatarInfo()));
         }
         catch (e:Error) {}
      }
   }
}
