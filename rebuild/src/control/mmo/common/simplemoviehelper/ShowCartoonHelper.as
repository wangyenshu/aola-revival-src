package mmo.common.simplemoviehelper
{
   /**
    * REVIVAL (aola-revival). The later common library's ShowCartoonHelper, in play.swf for the later
    * panels that name it (夜兰的试炼's 夜兰的故事, activity131205/leaguechallengeback/yelanchallenge):
    * getResAndShowCartoon(url, cls, callback) shows the comic `cls` of `url`, a film of pages turned
    * by its 上一页 / 下一页 and closed by its 关闭 (ShowMovieOrCartoonHelper), then calls back.
    */
   public class ShowCartoonHelper
   {
      public function ShowCartoonHelper()
      {
         super();
      }

      public function getResAndShowCartoon(url:String, cls:String, callback:Function = null):void
      {
         ShowMovieOrCartoonHelper.showMovieOrCartoon(true, url, cls, callback);
      }
   }
}
